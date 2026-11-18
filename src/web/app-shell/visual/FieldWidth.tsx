// U42 FieldWidth (BR425.1; AC9.13.2; performance-design.md PD-1, PD-4; logical-components.md
// LC-1): the one width of the settings screen's inputs. Cloudscape Input, Select and Autosuggest
// have no width property and fill their parent, so a FormField's one input is wrapped in this
// block, whose class takes the width from the --atlas-size-field token (480 px) and never grows
// past its container (max-width: 100%). The label, description and error text stay outside it,
// at the container's width. Only the class name is used here - tokens.ts is not imported, so the
// token table stays out of the entry.
import type { ReactNode } from 'react';
import './visual-kit.css';

export function FieldWidth({ children }: { readonly children: ReactNode }) {
  return (
    <div className="atlas-field-width" data-testid="field-width">
      {children}
    </div>
  );
}
