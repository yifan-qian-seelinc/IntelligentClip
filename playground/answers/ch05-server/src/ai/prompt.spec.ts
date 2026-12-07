import { buildSystemPrompt, MAX_CONTEXT_CHARS } from './prompt.js';

describe('buildSystemPrompt', () => {
  it('包含标题、链接和正文', () => {
    const prompt = buildSystemPrompt({
      title: 'NestJS 入门',
      url: 'https://example.com/nest',
      content: 'NestJS 是一个框架',
    });
    expect(prompt).toContain('标题：NestJS 入门');
    expect(prompt).toContain('链接：https://example.com/nest');
    expect(prompt).toContain('NestJS 是一个框架');
  });

  it('没有链接时不输出链接这一行', () => {
    expect(buildSystemPrompt({ title: 't', content: 'c' })).not.toContain(
      '链接',
    );
  });

  it('正文过长时截断', () => {
    const prompt = buildSystemPrompt({
      title: 't',
      content: 'x'.repeat(MAX_CONTEXT_CHARS + 100),
    });
    expect(prompt).toContain('[内容过长已截断]');
    expect(prompt.match(/x/g)).toHaveLength(MAX_CONTEXT_CHARS);
  });
});
