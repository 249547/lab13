import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';
import { trace } from './flow-trace.js';

@Injectable()
export class ParsePositiveIntPipe implements PipeTransform<string, number> {
  transform(value: string): number {
    const parsed = Number(value);
    if (!Number.isInteger(parsed) || parsed < 1) {
      throw new BadRequestException('Route id must be a positive integer.');
    }
    trace('PIPE', `ParsePositiveIntPipe: parsed route id ${parsed}`);
    return parsed;
  }
}
