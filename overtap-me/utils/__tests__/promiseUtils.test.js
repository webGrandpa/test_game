import { raceWithTimeout } from '../promiseUtils';

describe('raceWithTimeout', () => {
  test('resolves when the promise wins', async () => {
    const result = await raceWithTimeout(Promise.resolve('ok'), 1000);
    expect(result).toBe('ok');
  });

  test('rejects with the error code on timeout', async () => {
    const slow = new Promise(resolve => setTimeout(() => resolve('late'), 200));
    await expect(raceWithTimeout(slow, 10, 'MY_TIMEOUT')).rejects.toThrow('MY_TIMEOUT');
  });

  test('propagates the promise rejection', async () => {
    await expect(raceWithTimeout(Promise.reject(new Error('boom')), 1000)).rejects.toThrow('boom');
  });
});
