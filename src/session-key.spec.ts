import { AppModule } from './app.module';
import { ConfigService } from '@nestjs/config';

describe('session signing configuration', () => {
  it.each([undefined, '', '   '])(
    'fails closed for missing or empty session key %s',
    (key) => {
      const module = new AppModule({
        get: () => key,
      } as unknown as ConfigService);
      expect(() => module.configure({ apply: jest.fn() } as any)).toThrow(
        'COOKIE_SESSION_KEY',
      );
    },
  );
  it('accepts an injected nonempty key', () => {
    const apply = jest.fn().mockReturnValue({ forRoutes: jest.fn() });
    new AppModule({
      get: () => 'test-injected-signing-key',
    } as unknown as ConfigService).configure({ apply } as any);
    expect(apply).toHaveBeenCalledTimes(1);
  });
});
