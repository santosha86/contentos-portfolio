# generate-component

Generate a new React component following ContentOS patterns.

## Description
Creates a new React component using shadcn/ui patterns, TypeScript, and Tailwind CSS.

## Instructions

1. **Determine component type**:
   - UI component → `components/ui/`
   - Feature component → `components/`
   - Page component → `app/(dashboard)/`

2. **Create component file**:

   **For UI component** (`components/ui/<name>.tsx`):
   ```typescript
   import * as React from "react"
   import { cn } from "@/lib/utils"

   export interface <Name>Props extends React.HTMLAttributes<HTMLDivElement> {
     // Add props
   }

   const <Name> = React.forwardRef<HTMLDivElement, <Name>Props>(
     ({ className, ...props }, ref) => {
       return (
         <div
           ref={ref}
           className={cn("", className)}
           {...props}
         />
       )
     }
   )
   <Name>.displayName = "<Name>"

   export { <Name> }
   ```

   **For feature component** (`components/<name>.tsx`):
   ```typescript
   "use client"

   import { useState } from "react"
   import { Button } from "@/components/ui/button"
   import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

   interface <Name>Props {
     // Add props
   }

   export function <Name>({ }: <Name>Props) {
     return (
       <Card>
         <CardHeader>
           <CardTitle>Title</CardTitle>
         </CardHeader>
         <CardContent>
           {/* Content */}
         </CardContent>
       </Card>
     )
   }
   ```

3. **Add exports** if needed in `components/index.ts`

## Parameters
- `name`: Component name (required)
- `--type`: `ui` | `feature` | `page` (default: feature)
- `--with-state`: Include useState hooks
- `--with-form`: Include form handling

## Examples
```
/generate-component MetricsCard
/generate-component --type ui Badge
/generate-component --with-form UserSettings
```

## Patterns (ContentOS-specific)
- Use shadcn/ui components
- Use Tailwind CSS for styling
- Use `cn()` utility for class merging
- Client components need `"use client"` directive

## Scope
**Project-Specific** - ContentOS (Next.js + shadcn/ui + Tailwind)
