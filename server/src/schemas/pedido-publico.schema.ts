import { z } from 'zod';

const optionalText = (max: number) => z.string().trim().max(max).optional().default('');

export const pedidoPublicoItemSchema = z.object({
  producto_id: z.coerce.number().int().positive(),
  cantidad: z.coerce.number().int().min(1).max(20),
});

export const pedidoPublicoSchema = z
  .object({
    cliente: z.object({
      nombre: z.string().trim().min(1, 'Nombre es requerido').max(100),
      telefono: z.string().trim().min(6, 'Teléfono inválido').max(20),
      email: z.string().trim().email('Email inválido').max(150).optional().or(z.literal('')),
      direccion: optionalText(200),
    }),
    entrega: z.enum(['retiro', 'domicilio']),
    metodo_pago: z.enum(['efectivo', 'transferencia']),
    notas: optionalText(500),
    items: z.array(pedidoPublicoItemSchema).min(1, 'Agregá al menos un producto').max(50),
  })
  .superRefine((data, ctx) => {
    if (data.entrega === 'domicilio' && !data.cliente.direccion) {
      ctx.addIssue({
        code: 'custom',
        path: ['cliente', 'direccion'],
        message: 'La dirección es obligatoria para entrega a domicilio',
      });
    }
  });

export type PedidoPublicoInput = z.infer<typeof pedidoPublicoSchema>;
