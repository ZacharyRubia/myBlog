import { describe, it, expect } from 'vitest';
import { getExcerpt } from '../utils';

describe('getExcerpt', () => {
  it('should return empty string for empty input', () => {
    expect(getExcerpt('')).toBe('');
    expect(getExcerpt(null)).toBe('');
    expect(getExcerpt(undefined)).toBe('');
  });

  it('should return original text if length is less than maxLength', () => {
    const text = 'Hello World';
    expect(getExcerpt(text, 20)).toBe(text);
  });

  it('should truncate text and add ellipsis', () => {
    const text = '这是一段很长的文本，用于测试摘要截取功能。';
    const result = getExcerpt(text, 10);
    expect(result.length).toBeLessThanOrEqual(13);
    expect(result).toMatch(/…$/);
  });

  it('should break at punctuation', () => {
    const text = '这是第一段。这是第二段。这是第三段。';
    const result = getExcerpt(text, 10);
    expect(result).toBe('这是第一段。');
  });

  it('should handle newline characters', () => {
    const text = '第一行\n第二行\n第三行';
    const result = getExcerpt(text, 10);
    expect(result).not.toContain('\n');
    expect(result).not.toContain('\r');
  });
});
