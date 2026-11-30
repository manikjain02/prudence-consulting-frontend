import z4 from "zod/v4";

const loginValidationSchema = z4.object({
  email: z4.string().nonempty("Email is required"),
  password: z4.string().nonempty("Password is required"),
});

export type Tlogin = z4.infer<typeof loginValidationSchema>;
export default loginValidationSchema;
