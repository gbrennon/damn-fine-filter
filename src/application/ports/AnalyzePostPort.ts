import { AnalyzePostRequestDto } from '../dtos/AnalyzePostRequestDto.ts';
import { AnalyzePostResponseDto } from '../dtos/AnalyzePostResponseDto.ts';

export abstract class AnalyzePostPort {
  public abstract execute(request: AnalyzePostRequestDto): Promise<AnalyzePostResponseDto>;
}
