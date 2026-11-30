import z4 from "zod/v4";

const registrationValidationSchema = z4.object({
  name: z4.string().nonempty("Name is required"),
  email: z4.string().nonempty("Email is required"),
  password: z4.string().nonempty("Password is required"),
});

export type TRegister = z4.infer<typeof registrationValidationSchema>;
export default registrationValidationSchema;
