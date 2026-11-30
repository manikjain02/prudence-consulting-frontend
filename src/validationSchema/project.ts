import z4 from "zod/v4";

const projectValidationSchema = z4.object({
  name: z4.string().trim().nonempty("Name is required"),
  description: z4.string().trim().nonempty("Description is required"),
  status: z4.string().refine((val) => val === "active" || val === "completed", {
    error: "Status must be active or completed",
  }),
});

export type TProject = z4.infer<typeof projectValidationSchema>;
export default projectValidationSchema;
