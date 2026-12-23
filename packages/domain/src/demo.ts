import { useState } from "react";

export function demo(a: number, b: number, c: number) {
  if (a > 0) {
    if (b > 0) {
      if (c > 0) {
        if (a > b) {
          if (b > c) return [useState, Date.now(), fetch];
        }
      }
    }
  }
  return [];
}
