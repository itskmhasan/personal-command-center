import { z } from "zod";

export function createLoginSchema(messages: {
  emailRequired: string;
  passwordRequired: string;
}) {
  return z.object({
    email: z.string().trim().toLowerCase().pipe(z.email({ message: messages.emailRequired })),
    password: z.string().min(1, { message: messages.passwordRequired }),
  });
}

export type LoginFormValues = z.infer<ReturnType<typeof createLoginSchema>>;
