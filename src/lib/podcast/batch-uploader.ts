import fs from 'fs';
import path from 'path';
import { TranscriptParser } from './transcript-parser';

export interface PodcastFile {
  baseName: string;
  audioFile: string;
  transcriptFile: string;
  audioSize: number;
  transcriptSize: number;
}

export interface BatchUploadResult {
  success: boolean;
  processed: number;
  failed: number;
  errors: string[];
  files: PodcastFile[];
}

export class PodcastBatchUploader {
  private audioDir: string;
  private subtitleDir: string;
  private transcriptParser: TranscriptParser;

  constructor(audioDir: string, subtitleDir: string) {
    this.audioDir = audioDir;
    this.subtitleDir = subtitleDir;
    this.transcriptParser = new TranscriptParser();
  }

  async scanAndMatch(): Promise<PodcastFile[]> {
    const audioFiles = this.scanAudioFiles();
    const transcriptFiles = this.scanTranscriptFiles();
    
    const matchedFiles: PodcastFile[] = [];
    
    for (const audioFile of audioFiles) {
      const baseName = this.extractBaseName(audioFile);
      const transcriptFile = transcriptFiles.find(tf => 
        this.extractBaseName(tf).includes(baseName) || 
        baseName.includes(this.extractBaseName(tf))
      );
      
      if (transcriptFile) {
        const audioPath = path.join(this.audioDir, audioFile);
        const transcriptPath = path.join(this.subtitleDir, transcriptFile);
        
        matchedFiles.push({
          baseName,
          audioFile: audioPath,
          transcriptFile: transcriptPath,
          audioSize: fs.statSync(audioPath).size,
          transcriptSize: fs.statSync(transcriptPath).size
        });
      }
    }
    
    return matchedFiles;
  }

  private scanAudioFiles(): string[] {
    if (!fs.existsSync(this.audioDir)) {
      throw new Error(`音频目录不存在: ${this.audioDir}`);
    }
    
    return fs.readdirSync(this.audioDir)
      .filter(file => !file.startsWith('.'))
      .filter(file => /\.(mp3|wav|m4a)$/i.test(file));
  }

  private scanTranscriptFiles(): string[] {
    if (!fs.existsSync(this.subtitleDir)) {
      throw new Error(`字幕目录不存在: ${this.subtitleDir}`);
    }
    
    return fs.readdirSync(this.subtitleDir)
      .filter(file => !file.startsWith('.'))
      .filter(file => file.endsWith('_full.json'));
  }

  private extractBaseName(filename: string): string {
    return filename
      .replace(/\.(mp3|wav|m4a)$/i, '')
      .replace(/_full\.json$/, '')
      .replace(/_\d+$/, '');
  }

  async validateFiles(files: PodcastFile[]): Promise<{ valid: PodcastFile[], invalid: string[] }> {
    const valid: PodcastFile[] = [];
    const invalid: string[] = [];
    
    for (const file of files) {
      try {
        if (!fs.existsSync(file.audioFile)) {
          invalid.push(`音频文件不存在: ${file.audioFile}`);
          continue;
        }
        
        if (!fs.existsSync(file.transcriptFile)) {
          invalid.push(`转录文件不存在: ${file.transcriptFile}`);
          continue;
        }
        
        const isValidTranscript = TranscriptParser.validateTranscriptFile(file.transcriptFile);
        if (!isValidTranscript) {
          invalid.push(`转录文件格式无效: ${file.transcriptFile}`);
          continue;
        }
        
        valid.push(file);
      } catch (error) {
        invalid.push(`验证文件失败 ${file.baseName}: ${error instanceof Error ? error.message : '未知错误'}`);
      }
    }
    
    return { valid, invalid };
  }

  async uploadToR2(file: PodcastFile, r2Bucket: R2Bucket): Promise<{ audioKey: string, transcriptKey: string }> {
    const audioKey = `podcast/audio/${file.baseName}.mp3`;
    const transcriptKey = `podcast/transcripts/${file.baseName}_full.json`;
    
    const audioBuffer = fs.readFileSync(file.audioFile);
    const transcriptBuffer = fs.readFileSync(file.transcriptFile);
    
    await r2Bucket.put(audioKey, audioBuffer, {
      httpMetadata: {
        contentType: 'audio/mpeg'
      }
    });
    
    await r2Bucket.put(transcriptKey, transcriptBuffer, {
      httpMetadata: {
        contentType: 'application/json'
      }
    });
    
    return { audioKey, transcriptKey };
  }

  async processBatch(files: PodcastFile[], r2Bucket: R2Bucket): Promise<BatchUploadResult> {
    const result: BatchUploadResult = {
      success: true,
      processed: 0,
      failed: 0,
      errors: [],
      files: []
    };
    
    for (const file of files) {
      try {
        await this.uploadToR2(file, r2Bucket);
        result.processed++;
        result.files.push(file);
      } catch (error) {
        result.failed++;
        result.errors.push(`上传失败 ${file.baseName}: ${error instanceof Error ? error.message : '未知错误'}`);
      }
    }
    
    result.success = result.failed === 0;
    return result;
  }
}