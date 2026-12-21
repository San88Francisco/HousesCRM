import { ValidationPipe } from '@nestjs/common'
import { validationConfig } from 'src/common/config/validation.config'
import { ContractStatus } from '../entities/contract.entity'
import { CreateContractDto } from './create-contract.dto'

const pipe = new ValidationPipe(validationConfig)
const validate = (body: Record<string, unknown>): Promise<CreateContractDto> =>
  pipe.transform(body, { type: 'body', metatype: CreateContractDto }) as Promise<CreateContractDto>

const base = {
  commencement: '2026-01-01T00:00:00.000Z',
  monthlyPayment: 8000,
}

describe('CreateContractDto', () => {
  it('приймає активний договір без дати завершення', async () => {
    const dto = await validate({ ...base, status: ContractStatus.ACTIVE, termination: 'new' })
    expect(dto.termination).toBeNull()
  })

  it('приймає неактивний договір з датою завершення', async () => {
    const dto = await validate({ ...base, status: ContractStatus.INACTIVE, termination: '2026-06-01T00:00:00.000Z' })
    expect(dto.termination).toBeInstanceOf(Date)
  })

  it('відхиляє дату завершення, яка не є датою', async () => {
    await expect(validate({ ...base, status: ContractStatus.INACTIVE, termination: 'abc' })).rejects.toThrow()
  })

  it('відхиляє неактивний договір без дати завершення', async () => {
    await expect(validate({ ...base, status: ContractStatus.INACTIVE, termination: null })).rejects.toThrow()
  })
})
