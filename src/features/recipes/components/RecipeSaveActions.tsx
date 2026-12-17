'use client';

import { useRef } from 'react';
import { FormSubmit, useDocumentInfo, useEditDepth, useForm, useFormModified, useHotkey, useOperation } from '@payloadcms/ui';

export function RecipeSaveActions() {
  const { submit } = useForm();
  const { uploadStatus } = useDocumentInfo();
  const editDepth = useEditDepth();
  const modified = useFormModified();
  const operation = useOperation();
  const draftButton = useRef<HTMLButtonElement>(null);
  const saving = useRef(false);
  const uploading = uploadStatus === 'uploading';

  async function save(publishNow: boolean) {
    if (saving.current || uploading) return;
    saving.current = true;
    try {
      await submit({ overrides: { publishNow } });
    } finally {
      saving.current = false;
    }
  }

  useHotkey({ cmdCtrlKey: true, editDepth, keyCodes: ['s'] }, event => {
    event.preventDefault();
    event.stopPropagation();
    draftButton.current?.click();
  });

  return <>
    <FormSubmit buttonId="action-save" size="medium" type="button" disabled={uploading} onClick={() => void save(true)}>
      Zapisz i opublikuj
    </FormSubmit>
    <FormSubmit buttonId="action-save-draft" size="medium" type="button" buttonStyle="secondary" ref={draftButton}
      disabled={uploading || (operation === 'update' && !modified)} onClick={() => void save(false)}>
      Zapisz szkic
    </FormSubmit>
  </>;
}
