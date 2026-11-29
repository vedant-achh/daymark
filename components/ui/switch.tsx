"use client";

import { Switch as SwitchPrimitive } from "@base-ui/react/switch";
import type * as React from "react";
import { cn } from "@/lib/utils";

// Base UI's Switch, 20 by 32 px like the Animate UI one in consent-switch. That is under the 48 px target, so a caller
// puts it in a <label> row that is the target and carries the name. The thumb moves by `transform` only, mirrored in
// right-to-left, and holds still for reduced motion. The focus ring is the app's own 2 px signal outline.
type SwitchProps = Omit<React.ComponentProps<typeof SwitchPrimitive.Root>, "className"> & { className?: string };

function Switch({ className, ...props }: SwitchProps): React.JSX.Element {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        "relative flex h-5 w-8 shrink-0 items-center rounded-full border border-transparent px-px shadow-xs outline-offset-2 focus-visible:outline-2 focus-visible:outline-(--signal) data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50",
        "data-[checked]:bg-primary data-[unchecked]:bg-input",
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className="pointer-events-none block size-4 rounded-full bg-background transition-transform duration-150 ease-out motion-reduce:transition-none data-[checked]:translate-x-3 rtl:data-[checked]:-translate-x-3"
      />
    </SwitchPrimitive.Root>
  );
}

export { Switch, type SwitchProps };
