import React, { forwardRef } from "react";

const Button = forwardRef(function Button(
  { className = "gl-btn gl-btn-primary", ...props },
  ref
) {
  return (
    <button {...props} ref={ref} className={className} />
  );
});

export default Button;
