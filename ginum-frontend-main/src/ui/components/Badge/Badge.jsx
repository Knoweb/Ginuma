import React, { forwardRef } from "react";

const Badge = forwardRef(function Badge(
  { className = "gl-badge", ...props },
  ref
) {
  return <span {...props} ref={ref} className={className} />;
});

export default Badge;
