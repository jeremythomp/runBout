import { z } from "zod";

export const signupSchema = z
  .object({
    firstName: z
      .string()
      .min(1, "First name is required")
      .max(50, "First name must be less than 50 characters"),
    lastName: z
      .string()
      .min(1, "Last name is required")
      .max(50, "Last name must be less than 50 characters"),
    day: z
      .string()
      .min(1, "Day is required")
      .regex(/^(0?[1-9]|[12][0-9]|3[01])$/, "Please enter a valid day (1-31)"),
    month: z
      .string()
      .min(1, "Month is required")
      .regex(/^(0?[1-9]|1[0-2])$/, "Please enter a valid month (1-12)"),
    year: z
      .string()
      .min(4, "Year is required")
      .regex(/^(19|20)\d{2}$/, "Please enter a valid year"),
    email: z.string().email("Please enter a valid email address"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
        "Password must contain at least one uppercase letter, one lowercase letter, and one number"
      ),
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  })
  .refine(
    (data) => {
      const currentYear = new Date().getFullYear();
      const birthYear = parseInt(data.year);
      const age = currentYear - birthYear;
      return age >= 13;
    },
    {
      message: "You must be at least 13 years old",
      path: ["year"],
    }
  );

export const loginSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  rememberMe: z.boolean(),
});

export type SignupFormData = z.infer<typeof signupSchema>;
export type LoginFormData = z.infer<typeof loginSchema>;