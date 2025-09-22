interface TranscriptWord {
  word: string;
  start: number;
  end: number;
  score: number;
}

interface TranscriptSegment {
  start: number;
  end: number;
  text: string;
  words: TranscriptWord[];
}

interface FullTranscriptData {
  segments: TranscriptSegment[];
  word_segments: TranscriptWord[];
}

interface ParsedTranscriptSegment {
  startTime: number; // milliseconds
  endTime: number; // milliseconds
  textOriginal: string;
  wordTimings: Array<{
    word: string;
    start: number;
    end: number;
    confidence: number;
  }>;
}

export class TranscriptParser {
  static parseFullTranscript(jsonContent: string): ParsedTranscriptSegment[] {
    try {
      const data: FullTranscriptData = JSON.parse(jsonContent);
      
      if (!data.segments || !Array.isArray(data.segments)) {
        throw new Error('Invalid transcript format: missing segments array');
      }

      return data.segments.map(segment => ({
        startTime: Math.round(segment.start * 1000), // convert to milliseconds
        endTime: Math.round(segment.end * 1000),
        textOriginal: segment.text.trim(),
        wordTimings: segment.words?.map(word => ({
          word: word.word,
          start: word.start,
          end: word.end,
          confidence: word.score
        })) || []
      }));
    } catch (error) {
      throw new Error(`Failed to parse transcript: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  static extractMetadata(jsonContent: string): {
    totalDuration: number;
    wordCount: number;
    averageConfidence: number;
  } {
    try {
      const data: FullTranscriptData = JSON.parse(jsonContent);
      
      const totalDuration = data.segments.length > 0 
        ? Math.max(...data.segments.map(s => s.end)) 
        : 0;
      
      const allWords = data.segments.flatMap(s => s.words || []);
      const wordCount = allWords.length;
      const averageConfidence = wordCount > 0 
        ? allWords.reduce((sum, word) => sum + word.score, 0) / wordCount 
        : 0;

      return {
        totalDuration: Math.round(totalDuration),
        wordCount,
        averageConfidence: Math.round(averageConfidence * 1000) / 1000
      };
    } catch (error) {
      throw new Error(`Failed to extract metadata: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  static validateTranscriptFile(filePath: string): boolean {
    return filePath.endsWith('_full.json');
  }
}