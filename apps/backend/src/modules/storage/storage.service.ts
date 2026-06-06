import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as AWS from 'aws-sdk';
import { v4 as uuid } from 'uuid';
import * as path from 'path';

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private readonly s3: AWS.S3;
  private readonly bucket: string;

  constructor(private config: ConfigService) {
    this.bucket = config.get('s3.bucket', 'fnb-saas');
    this.s3 = new AWS.S3({
      endpoint: config.get('s3.endpoint', 'http://localhost:9000'),
      accessKeyId: config.get('s3.accessKey', 'minioadmin'),
      secretAccessKey: config.get('s3.secretKey', 'minioadmin'),
      s3ForcePathStyle: true,
      signatureVersion: 'v4',
    });
  }

  async uploadFile(file: Express.Multer.File, folder = 'uploads'): Promise<string> {
    const ext = path.extname(file.originalname);
    const key = `${folder}/${uuid()}${ext}`;

    await this.s3.upload({
      Bucket: this.bucket,
      Key: key,
      Body: file.buffer,
      ContentType: file.mimetype,
      ACL: 'public-read',
    }).promise();

    const endpoint = this.config.get<string>('s3.publicUrl') || this.config.get<string>('s3.endpoint') || 'http://localhost:9000';
    return `${endpoint}/${this.bucket}/${key}`;
  }

  async deleteFile(url: string): Promise<void> {
    try {
      const endpoint = this.config.get('s3.endpoint', 'http://localhost:9000');
      const key = url.replace(`${endpoint}/${this.bucket}/`, '');
      await this.s3.deleteObject({ Bucket: this.bucket, Key: key }).promise();
    } catch (err) {
      this.logger.error('Failed to delete file:', err);
    }
  }

  async getPresignedUrl(key: string, expiresIn = 3600): Promise<string> {
    return this.s3.getSignedUrlPromise('getObject', {
      Bucket: this.bucket,
      Key: key,
      Expires: expiresIn,
    });
  }
}
