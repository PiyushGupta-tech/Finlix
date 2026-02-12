import { Request, Response, NextFunction } from 'express';
import { ResponseHandler } from '../utils/response';
import { AppError } from '../middleware/errorHandler';

export class CallbackController {
  /**
   * Generic callback handler for any OAuth provider
   */
  public static async genericCallback(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      console.log('=== Generic OAuth Callback Received ===');
      console.log('Timestamp:', new Date().toISOString());
      console.log('Method:', req.method);
      console.log('URL:', req.url);
      console.log('Headers:', JSON.stringify(req.headers, null, 2));
      console.log('Query Parameters:', JSON.stringify(req.query, null, 2));
      console.log('Body Data:', JSON.stringify(req.body, null, 2));

      const callbackData = {
        timestamp: new Date().toISOString(),
        method: req.method,
        url: req.url,
        headers: req.headers,
        query: req.query,
        body: req.body,
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        referer: req.get('Referer'),
        origin: req.get('Origin'),
      };

      console.log('=== Complete Generic Callback Data ===');
      console.log(JSON.stringify(callbackData, null, 2));
      console.log('=== End Generic Callback Data ===');

      ResponseHandler.success(res, {
        message: 'Generic callback received successfully',
        data: callbackData,
        status: 'success'
      }, 'Generic callback processed successfully');

    } catch (error) {
      console.error('Error in generic callback:', error);
      next(error);
    }
  }

  /**
   * Test callback endpoint
   */
  public static async testCallback(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      console.log('=== Test Callback Received ===');
      console.log('This is a test endpoint to verify callback functionality');
      
      const testData = {
        timestamp: new Date().toISOString(),
        message: 'Test callback working',
        receivedData: {
          query: req.query,
          body: req.body,
          headers: req.headers
        }
      };

      console.log('Test Data:', JSON.stringify(testData, null, 2));

      ResponseHandler.success(res, testData, 'Test callback successful');

    } catch (error) {
      console.error('Error in test callback:', error);
      next(error);
    }
  }
}

