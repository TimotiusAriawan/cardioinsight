"use client";

import { useEffect } from "react";

export function Assessment() {
  useEffect(() => {
    void import("./assessment-controller.js");
  }, []);

  return null;
}
