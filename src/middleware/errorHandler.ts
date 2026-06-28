import { Request, Response, NextFunction } from 'express';
import { ApiResponse } from '../types';

export function errorHandler(err: Error, _req: Request, res: Response, _next: NextFunction) {
  console.error('Unhandled error:', err);

  const body: ApiResponse = {
    success: false,
    data: null,
    message: 'Internal server error',
    error: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong',
  };

  res.status(500).json(body);
}
