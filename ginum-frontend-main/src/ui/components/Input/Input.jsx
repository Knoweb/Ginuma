import React, { forwardRef } from "react";

const Input = forwardRef(function Input(
  { className = "gl-input", ...props },
  ref
) {
  return (
    <input {...props} ref={ref} className={className} />
  );
});

export default Input;
