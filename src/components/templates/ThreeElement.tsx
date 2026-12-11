import { createElement, forwardRef, type ComponentType, type ElementType, type ReactNode } from "react";

type ThreeElementProps = {
  type: ElementType;
  children?: ReactNode;
  "data-tsd-source"?: string;
} & Record<string, unknown>;

/**
 * The preview's source tagger adds data-tsd-source to JSX elements. React Three
 * Fiber treats dashed props as nested object paths, so that preview-only prop
 * otherwise crashes while creating lights, geometries, and materials.
 */
export const ThreeElement = forwardRef<unknown, ThreeElementProps>(({ type, ...props }, ref) => {
  const { "data-tsd-source": _sourceTag, ...threeProps } = props;
  return createElement(type as string | ComponentType<Record<string, unknown>>, { ...threeProps, ref });
});
ThreeElement.displayName = "ThreeElement";
