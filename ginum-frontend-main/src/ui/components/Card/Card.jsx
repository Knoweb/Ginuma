import React, { forwardRef } from "react";

const Card = forwardRef(function Card(
  { className = "gl-card", ...props },
  ref
) {
  return (
    <div {...props} ref={ref} className={className} />
  );
});

export default Card;
