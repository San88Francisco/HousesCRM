import { ServiceUnavailableException } from '@nestjs/common'
import { getExchangeRates } from './exchange-rates.util'

const mockNbu = (body: unknown): void => {
  global.fetch = jest.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve(body) }) as unknown as typeof fetch
}

describe('getExchangeRates', () => {
  const originalFetch = global.fetch
  afterEach(() => {
    global.fetch = originalFetch
  })

  it('повертає курси, коли НБУ віддав усі валюти', async () => {
    mockNbu([
      { cc: 'USD', rate: 41.5 },
      { cc: 'EUR', rate: 45 },
      { cc: 'PLN', rate: 10.5 },
    ])
    await expect(getExchangeRates(new Date(2026, 0, 15))).resolves.toEqual({ UAH: 1, USD: 41.5, EUR: 45, PLN: 10.5 })
  })

  it('кидає помилку, якщо курсу немає (інакше ціна стане Infinity)', async () => {
    mockNbu([])
    await expect(getExchangeRates(new Date(2026, 0, 15))).rejects.toBeInstanceOf(ServiceUnavailableException)
  })
})
