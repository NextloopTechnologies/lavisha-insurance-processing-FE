"use client";
import React from "react";
import { TextField } from "./Field";

const InputComponent = ({ placeHolder, ...props }: { placeHolder: string } & Omit<React.ComponentProps<typeof TextField>, "label">) => (
  <TextField label={placeHolder} {...props} />
);

export default InputComponent;
