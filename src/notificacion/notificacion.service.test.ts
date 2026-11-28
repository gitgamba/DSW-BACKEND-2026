import { expect, it, jest } from '@jest/globals';
import { marcarLeidasSchema } from './notificacion.schema.js';

const prisma = {
  notificacion: { updateMany: jest.fn<(cambio: unknown) => unknown>((cambio) => cambio) },
  $transaction: jest.fn<(operaciones: unknown[]) => Promise<void>>().mockResolvedValue(undefined),
};
jest.unstable_mockModule('../shared/prisma.js', () => ({ prisma }));

const { marcarLeidas } = await import('./notificacion.service.js');

it('marca en una transacción solo los avisos solicitados que pertenecen al usuario', async () => {
  await marcarLeidas(7, [10, 20]);

  expect(prisma.notificacion.updateMany).toHaveBeenCalledWith({
    where: { id: { in: [10, 20] }, movimiento: { usuarioId: 7 }, leida: false },
    data: { leida: true },
  });
  expect(prisma.$transaction).toHaveBeenCalledWith([prisma.notificacion.updateMany.mock.results[0].value]);
});

it('rechaza los lotes vacíos y los IDs que no caben en un entero positivo de SQL Server', () => {
  for (const ids of [[], [0], [1.5], [2147483648], ['2']]) {
    expect(marcarLeidasSchema.safeParse({ ids }).success).toBe(false);
  }
  expect(marcarLeidasSchema.parse({ ids: [1, 2] })).toEqual({ ids: [1, 2] });
});
