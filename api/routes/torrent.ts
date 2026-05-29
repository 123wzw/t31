import { Router, type Request, type Response, type NextFunction } from 'express';
import multer from 'multer';
import { parseTorrentFile, parseMagnetLink } from '../services/torrentParser.js';
import { enrichMagnetWithDHT } from '../services/dhtMetadata.js';
import type { ParseResponse } from '../../shared/torrent.js';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024,
  },
});

router.post('/parse-file', upload.single('torrent'), async (req, res, next) => {
  try {
    if (!req.file) {
      const response: ParseResponse = {
        success: false,
        error: 'No file uploaded',
      };
      return res.status(400).json(response);
    }

    const data = await parseTorrentFile(req.file.buffer);
    const response: ParseResponse = {
      success: true,
      data,
    };
    res.json(response);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to parse torrent file';
    const response: ParseResponse = {
      success: false,
      error: message,
    };
    res.status(400).json(response);
  }
});

router.post('/parse-magnet', async (req, res, next) => {
  try {
    const { magnet } = req.body;

    if (!magnet || typeof magnet !== 'string') {
      const response: ParseResponse = {
        success: false,
        error: 'Magnet link is required',
      };
      return res.status(400).json(response);
    }

    if (!magnet.startsWith('magnet:?')) {
      const response: ParseResponse = {
        success: false,
        error: 'Invalid magnet link format',
      };
      return res.status(400).json(response);
    }

    const basicData = await parseMagnetLink(magnet);

    if (basicData.files.length > 0) {
      const response: ParseResponse = {
        success: true,
        data: basicData,
      };
      return res.json(response);
    }

    try {
      const enrichedData = await enrichMagnetWithDHT(basicData, { timeout: 30000 });
      const response: ParseResponse = {
        success: true,
        data: enrichedData,
      };
      return res.json(response);
    } catch (dhtError) {
      basicData.dhtFailed = true;
      const response: ParseResponse = {
        success: true,
        data: basicData,
      };
      return res.json(response);
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to parse magnet link';
    const response: ParseResponse = {
      success: false,
      error: message,
    };
    res.status(400).json(response);
  }
});

router.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  const message = err instanceof Error ? err.message : 'Failed to process request';
  const response: ParseResponse = {
    success: false,
    error: message,
  };
  res.status(400).json(response);
});

export default router;
