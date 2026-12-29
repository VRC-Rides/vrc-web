import type { ReactNode } from "react";

import { FileInput, Select } from "@/components/common/Fields";
import { Input } from "@/components/ui/Input";

const GRID = "gap-fl-s grid grid-cols-[repeat(auto-fit,minmax(min(100%,calc(13*var(--u))),1fr))]";
const PHOTO = "image/jpeg,image/png,image/webp,image/heic";

/** The driver's license fields (names are the API's own). `disabled` while sample documents are used. */
export function LicenseFields({ disabled }: { disabled?: boolean }): JSX.Element {
  return (
    <fieldset className={GRID} disabled={disabled}>
      <Input label="Driver's license number" name="license_number" required={!disabled} />
      <Select label="Issuing country" name="issuing_country" defaultValue="US">
        <option value="US">United States</option>
        <option value="CA">Canada</option>
      </Select>
      <Input
        label="Issuing state or province"
        name="issuing_region"
        placeholder="ID, ON"
        required={!disabled}
      />
      <Input label="Expiry date" name="expiry_date" type="date" required={!disabled} />
      <Input label="Date of birth" name="date_of_birth" type="date" required={!disabled} />
      <FileInput
        label="Front of driver's license"
        name="front_image"
        accept={PHOTO}
        required={!disabled}
        personalDocument
      />
      <FileInput
        label="Back of driver's license"
        name="back_image"
        accept={PHOTO}
        required={!disabled}
      />
    </fieldset>
  );
}

/** The renter's own insurance proof (guest checkout names). */
export function InsuranceFields({ disabled }: { disabled?: boolean }): JSX.Element {
  return (
    <fieldset className="space-y-fl-s" disabled={disabled}>
      <div className={GRID}>
        <Input label="Insurer" name="insurance_provider" required={!disabled} />
        <Input label="Policy number" name="insurance_policy_number" required={!disabled} />
      </div>
      <FileInput
        label="Insurance card or policy document"
        name="insurance_document"
        required={!disabled}
        personalDocument
      />
    </fieldset>
  );
}

export interface FieldPart {
  key: string;
  node: ReactNode;
  cell?: boolean;
}

/** The same license questions one by one, for steps that share them over pages. */
export function licenseParts(disabled?: boolean): FieldPart[] {
  return [
    {
      key: "lic-number",
      cell: true,
      node: (
        <Input
          label="Driver's license number"
          name="license_number"
          required={!disabled}
          disabled={disabled}
        />
      ),
    },
    {
      key: "lic-country",
      cell: true,
      node: (
        <Select
          label="Issuing country"
          name="issuing_country"
          defaultValue="US"
          disabled={disabled}
        >
          <option value="US">United States</option>
          <option value="CA">Canada</option>
        </Select>
      ),
    },
    {
      key: "lic-region",
      cell: true,
      node: (
        <Input
          label="Issuing state or province"
          name="issuing_region"
          placeholder="ID, ON"
          required={!disabled}
          disabled={disabled}
        />
      ),
    },
    {
      key: "lic-expiry",
      cell: true,
      node: (
        <Input
          label="Expiry date"
          name="expiry_date"
          type="date"
          required={!disabled}
          disabled={disabled}
        />
      ),
    },
    {
      key: "lic-dob",
      cell: true,
      node: (
        <Input
          label="Date of birth"
          name="date_of_birth"
          type="date"
          required={!disabled}
          disabled={disabled}
        />
      ),
    },
    {
      key: "lic-front",
      cell: true,
      node: (
        <fieldset disabled={disabled}>
          <FileInput
            label="Front of driver's license"
            name="front_image"
            accept={PHOTO}
            required={!disabled}
            personalDocument
          />
        </fieldset>
      ),
    },
    {
      key: "lic-back",
      cell: true,
      node: (
        <fieldset disabled={disabled}>
          <FileInput
            label="Back of driver's license"
            name="back_image"
            accept={PHOTO}
            required={!disabled}
          />
        </fieldset>
      ),
    },
  ];
}

export function insuranceParts(disabled?: boolean): FieldPart[] {
  return [
    {
      key: "ins-provider",
      cell: true,
      node: (
        <Input label="Insurer" name="insurance_provider" required={!disabled} disabled={disabled} />
      ),
    },
    {
      key: "ins-policy",
      cell: true,
      node: (
        <Input
          label="Policy number"
          name="insurance_policy_number"
          required={!disabled}
          disabled={disabled}
        />
      ),
    },
    {
      key: "ins-document",
      node: (
        <fieldset disabled={disabled}>
          <FileInput
            label="Insurance card or policy document"
            name="insurance_document"
            required={!disabled}
            personalDocument
          />
        </fieldset>
      ),
    },
  ];
}
