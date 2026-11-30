"use client";
import { jsonApiService } from "@/services/jsonApiService";
import { PATHNAME } from "@/utils/constants";
import registrationValidationSchema, {
  TRegister,
} from "@/validationSchema/register";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import React from "react";
import { Controller, FormProvider, useForm } from "react-hook-form";

const page = () => {
  const router = useRouter();
  const registerFormMethod = useForm<TRegister>({
    defaultValues: {
      name: "Manik",
      email: "manik.jain02+1@gmail.com",
      password: "ManikJain1",
    },
    resolver: zodResolver(registrationValidationSchema),
  });

  const { control, handleSubmit } = registerFormMethod;

  const { mutate, isPending } = useMutation({
    mutationFn: async (data: TRegister) => {
      return await jsonApiService.createResource({
        resource: "/users/register",
        data,
      });
    },
    onSuccess: (variables) => {
      jsonApiService.setUserToken(variables.user.token);
      document.cookie = `token=${variables.user.token}; max-age=${60 * 60 * 24 * 7}; path=/; SameSite=Lax`;
      router.replace(PATHNAME.dashboard.index);
    },
    onError: () => {},
  });

  const handleRegister = handleSubmit(async (data) => mutate(data));

  return (
    <div className="p-2">
      <div className="flex flex-col gap-4">
        <FormProvider {...registerFormMethod}>
          <Controller
            name="name"
            control={control}
            render={({ field: { value, onChange } }) => {
              return (
                <div className="flex flex-row gap-1">
                  <p className="text-black">Name</p>
                  <input
                    value={value}
                    onChange={onChange}
                    className="border text-black"
                  />
                </div>
              );
            }}
          />
          <Controller
            name="email"
            control={control}
            render={({ field: { value, onChange } }) => {
              return (
                <div className="flex flex-row gap-1">
                  <p className="text-black">Email</p>
                  <input
                    value={value}
                    onChange={onChange}
                    className="border text-black"
                  />
                </div>
              );
            }}
          />
          <Controller
            name="password"
            control={control}
            render={({ field: { value, onChange } }) => {
              return (
                <div className="flex flex-row gap-1">
                  <p className="text-black">Password</p>
                  <input
                    value={value}
                    onChange={onChange}
                    className="border text-black"
                  />
                </div>
              );
            }}
          />
        </FormProvider>
      </div>
      <button
        className="border bg-green-600 px-2"
        onClick={handleRegister}
        disabled={isPending}
      >
        Register
      </button>
    </div>
  );
};

export default page;
