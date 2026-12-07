import { SecretBox } from './secret-box.js';

describe('SecretBox', () => {
  const box = new SecretBox('11'.repeat(32));

  it('加密后能解密回原文', () => {
    expect(box.decrypt(box.encrypt('feishu-secret'))).toBe('feishu-secret');
  });

  it('同样的明文每次加密结果都不同（随机 iv）', () => {
    expect(box.encrypt('same')).not.toBe(box.encrypt('same'));
  });

  it('密文里看不到明文', () => {
    expect(box.encrypt('feishu-secret')).not.toContain('feishu-secret');
  });

  it('密文被篡改时解密失败', () => {
    const [iv, tag, data] = box.encrypt('feishu-secret').split('.');
    const flipped = Buffer.from(data, 'base64');
    flipped[0] ^= 1;
    expect(() =>
      box.decrypt([iv, tag, flipped.toString('base64')].join('.')),
    ).toThrow();
  });

  it('换了密钥就解不开', () => {
    const other = new SecretBox('22'.repeat(32));
    expect(() => other.decrypt(box.encrypt('feishu-secret'))).toThrow();
  });

  it('密钥长度不对时直接报错', () => {
    expect(() => new SecretBox('abcd')).toThrow(/32 bytes/);
  });
});
