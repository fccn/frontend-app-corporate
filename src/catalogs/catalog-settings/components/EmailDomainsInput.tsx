import { useEffect, useState } from 'react';
import { useIntl } from '@edx/frontend-platform/i18n';
import { Form } from '@openedx/paragon';

import messages from '../messages';
import { parseEmailDomains } from '../utils';

type EmailDomainsInputProps = {
  value: string[] | undefined;
  onChange: (newValue: string[]) => void;
  onBlur?: () => void;
  isEditable: (key: string) => boolean;
  errorMessage?: string;
};

/**
 * The allowed email domains of a catalog, typed as one comma-separated list.
 *
 * The backend stores each domain in lowercase and without "@", so "@empresa.com" and "empresa.com"
 * are the same domain.
 */
const EmailDomainsInput = ({
  value, onChange, onBlur, isEditable, errorMessage,
}: EmailDomainsInputProps) => {
  const intl = useIntl();

  const [displayValue, setDisplayValue] = useState('');

  // Sync displayValue when value changes (e.g., from backend or reset)
  useEffect(() => {
    if (Array.isArray(value)) {
      setDisplayValue(value.join(', '));
    }
  }, [value]);

  const handleInputChange = (e) => {
    setDisplayValue(e.target.value); // allow typing commas freely
  };
  const handleBlur = () => {
    // Parse into clean array when user leaves the input
    onChange(parseEmailDomains(displayValue));
    onBlur?.();
  };

  return (
    <Form.Group controlId="allowedEmailDomains" isInvalid={!!errorMessage}>
      <Form.Label className="h5 x-small">
        {intl.formatMessage(messages['corporate.catalog.form.email.regexes.field'])}
      </Form.Label>
      <Form.Control
        type="text"
        value={displayValue}
        onChange={handleInputChange}
        onBlur={handleBlur} // only parse array on blur
        disabled={!isEditable('allowedEmailDomains')}
      />
      <Form.Text>
        {intl.formatMessage(messages['corporate.catalog.form.email.regexes.description'])}
      </Form.Text>
      {errorMessage && (
        <Form.Control.Feedback type="invalid">
          {errorMessage}
        </Form.Control.Feedback>
      )}
    </Form.Group>
  );
};

export default EmailDomainsInput;
