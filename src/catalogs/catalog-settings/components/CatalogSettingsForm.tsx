import {
  useImperativeHandle, forwardRef,
} from 'react';
import { Controller, Resolver, useForm } from 'react-hook-form';
import { useIntl } from '@edx/frontend-platform/i18n';
import { Col, Form, Stack } from '@openedx/paragon';

import { yupValidationResolver } from '@src/utils';

import { useCurrentUser } from '@src/hooks';
import { CATALOG_VISIBILITY } from '@src/constants';
import { InferType } from 'yup';
import { useNotification } from '@src/notification';
import { useCatalogDetails } from '@src/catalogs/data/hooks';
import { useUpdateCatalog } from '../data/hooks';
import { CATALOG_VISIBILITY_VALUES, getCatalogSchema, isoToDateInputValue } from '../utils';
import messages from '../messages';
import EmailDomainsInput from './EmailDomainsInput';

interface CatalogSettingsFormProps {
  catalogSlug: string;
  limitedEditableFields?: string[];
  onSuccess?: () => void;
}

export interface CatalogSettingsFormRef {
  submitForm: () => void;
}

const CatalogSettingsForm = forwardRef<CatalogSettingsFormRef, CatalogSettingsFormProps>(
  ({
    catalogSlug,
    limitedEditableFields = ['alternativeLink', 'authorizationMessage', 'supportEmail', 'allowedEmailDomains'],
    onSuccess,
  }, ref) => {
    const intl = useIntl();
    const { showNotification } = useNotification();
    const { isAdmin } = useCurrentUser();
    const updateCatalogMutation = useUpdateCatalog();
    const { data: catalogDetails } = useCatalogDetails({
      catalogSlug,
    });
    const schema = getCatalogSchema(intl);
    type CatalogFormValues = InferType<typeof schema>;

    const {
      register, control, handleSubmit, setValue, setError, watch, formState: { errors },
    } = useForm<CatalogFormValues>({
      defaultValues: {
        ...catalogDetails,
        availableStartDate: catalogDetails?.availableStartDate ?? '',
        availableEndDate: catalogDetails?.availableEndDate ?? '',
      },
      resolver: yupValidationResolver(schema) as Resolver<CatalogFormValues>,
      mode: 'onBlur',
    });

    const canEditAllFields = isAdmin;
    const isEditable = (fieldName: string) => canEditAllFields || limitedEditableFields.includes(fieldName);

    // The API rejects Self Enrollment on an Invitation only catalog, so choosing
    // Invitation only turns the switch off (both fields go in the same PATCH) and
    // keeps it disabled while that visibility is selected.
    const visibility = watch('visibility');
    const isInvitationOnly = visibility === CATALOG_VISIBILITY.INVITATION_ONLY;

    const handleFormSubmit = (data: CatalogFormValues) => {
      if (data && catalogDetails) {
        const parsedStartData = new Date(data.availableStartDate).toISOString();
        const parsedEndData = new Date(data.availableEndDate).toISOString();
        updateCatalogMutation.mutate({
          catalogId: catalogDetails.id,
          data: {
            ...data,
            availableStartDate: parsedStartData,
            availableEndDate: parsedEndData,
            allowedEmailDomains: data.allowedEmailDomains ?? [],
          },
        }, {
          onSuccess: () => {
            showNotification(intl.formatMessage(
              messages['corporate.catalog.settings.modal.notification.success'],
            ), 'success');
            onSuccess?.();
          },
          onError: (error: any) => {
            // 400 {"is_self_enrollment": ["..."]}: Invitation only + Self Enrollment.
            const selfEnrollmentErrors = error?.response?.status === 400
              ? error.response.data?.is_self_enrollment
              : undefined;
            if (Array.isArray(selfEnrollmentErrors) && selfEnrollmentErrors.length) {
              setError('isSelfEnrollment', { type: 'server', message: selfEnrollmentErrors.join(' ') });
            }
            showNotification(intl.formatMessage(
              messages['corporate.catalog.settings.modal.notification.error'],
            ), 'error');
          },
        });
      }
    };

    useImperativeHandle(ref, () => ({
      submitForm: handleSubmit(handleFormSubmit),
    }));

    return (
      <Stack gap={3} className="py-4">
        {/* General Information Section */}
        <h3 className="h3 text-primary-400">
          {intl.formatMessage(messages['corporate.catalog.form.general.information.title'])}
        </h3>

        {/* Catalog Name */}
        <Form.Group controlId="name" isInvalid={!!errors.name}>
          <Form.Label className="h5 x-small">
            {intl.formatMessage(messages['corporate.catalog.form.name.field'])}
          </Form.Label>
          <Form.Control id="name" {...register('name')} type="text" disabled={!isEditable('name')} />
          {errors.name && (
            <Form.Control.Feedback type="invalid">
              {errors.name.message}
            </Form.Control.Feedback>
          )}
        </Form.Group>

        {/* Alternative Link */}
        <Form.Group controlId="alternativeLink" isInvalid={!!errors.alternativeLink}>
          <Form.Label className="h5 x-small">
            {intl.formatMessage(messages['corporate.catalog.form.alternative.link.field'])}
          </Form.Label>
          <Form.Control
            id="alternativeLink"
            {...register('alternativeLink')}
            type="url"
            disabled={!isEditable('alternativeLink')}
          />
          {errors.alternativeLink && (
            <Form.Control.Feedback type="invalid">
              {errors.alternativeLink.message}
            </Form.Control.Feedback>
          )}
        </Form.Group>

        {/* Support Email */}
        <Form.Group controlId="supportEmail" isInvalid={!!errors.supportEmail}>
          <Form.Label className="h5 x-small">
            {intl.formatMessage(messages['corporate.catalog.form.support.email.field'])}
          </Form.Label>
          <Form.Control
            id="supportEmail"
            {...register('supportEmail')}
            type="email"
            disabled={!isEditable('supportEmail')}
          />
          {errors.supportEmail && (
            <Form.Control.Feedback type="invalid">
              {errors.supportEmail.message}
            </Form.Control.Feedback>
          )}
        </Form.Group>

        {/* Divider */}
        <hr className="w-100" />

        {/* Enrollment Settings Section */}
        <h3 className="h3 text-primary-400">
          {intl.formatMessage(messages['corporate.catalog.form.enrollment.settings.title'])}
        </h3>

        {/* Enrollment Limits Group */}
        <Form.Row>
          <Form.Group as={Col} controlId="courseEnrollmentLimit">
            <Form.Label className="h5 x-small">
              {intl.formatMessage(messages['corporate.catalog.form.course.enrollment.limit.field'])}
            </Form.Label>
            <Form.Control
              id="courseEnrollmentLimit"
              {...register('courseEnrollmentsLimit')}
              type="number"
              disabled={!isEditable('courseEnrollmentLimit')}
            />
          </Form.Group>

          <Form.Group as={Col} controlId="userLimit">
            <Form.Label className="h5 x-small">
              {intl.formatMessage(messages['corporate.catalog.form.user.limit.field'])}
            </Form.Label>
            <Form.Control
              id="userLimit"
              {...register('userLimit')}
              type="number"
              disabled={!isEditable('userLimit')}
            />
          </Form.Group>
        </Form.Row>

        {/* Date Range Group */}
        <Form.Row>
          <Controller
            control={control}
            name="availableStartDate"
            render={({ field: { value, onChange } }) => (
              <Form.Group as={Col} controlId="availableStartDate">
                <Form.Label className="h5 x-small">
                  {intl.formatMessage(messages['corporate.catalog.form.available.start.date.field'])}
                </Form.Label>
                <Form.Control
                  id="availableStartDate"
                  value={isoToDateInputValue(value)}
                  onChange={(e) => onChange(e.target.value)}
                  type="date"
                  disabled={!isEditable('availableStartDate')}
                />
              </Form.Group>
            )}
          />

          <Controller
            control={control}
            name="availableEndDate"
            render={({ field: { value, onChange }, fieldState: { error } }) => (
              <Form.Group isInvalid={!!error} as={Col} controlId="availableEndDate">
                <Form.Label className="h5 x-small">
                  {intl.formatMessage(messages['corporate.catalog.form.available.end.date.field'])}
                </Form.Label>
                <Form.Control
                  id="availableEndDate"
                  value={isoToDateInputValue(value)}
                  onChange={(e) => onChange(e.target.value)}
                  type="date"
                  disabled={!isEditable('availableEndDate')}
                />
                {error && (
                  <Form.Control.Feedback type="invalid">{error.message}</Form.Control.Feedback>
                )}
              </Form.Group>
            )}
          />
        </Form.Row>

        <h3 className="h3 text-primary-400">
          {intl.formatMessage(messages['corporate.catalog.form.enrollment.authorization.title'])}
        </h3>
        {/* Authorization Message */}
        <Form.Row>
          <Form.Group as={Col} controlId="authorizationMessage">
            <Form.Label className="h5 x-small">
              {intl.formatMessage(messages['corporate.catalog.form.authorization.message.field'])}
            </Form.Label>
            <Form.Control
              id="authorizationMessage"
              {...register('authorizationMessage')}
              as="textarea"
              disabled={!isEditable('authorizationMessage')}
              placeholder={intl.formatMessage(
                messages['corporate.catalog.form.authorization.message.placeholder'],
              )}
            />
          </Form.Group>
        </Form.Row>

        {/* Divider */}
        <hr className="w-100" />

        {/* Advanced Settings Section */}
        <h3 className="h3 text-primary-400">
          {intl.formatMessage(messages['corporate.catalog.form.advanced.settings.title'])}
        </h3>

        {/* Visibility */}
        <Form.Group controlId="visibility">
          <Form.Label className="h5 x-small">
            {intl.formatMessage(messages['corporate.catalog.form.visibility.field'])}
          </Form.Label>
          <Form.Control
            as="select"
            {...register('visibility', {
              onChange: (e) => {
                if (e.target.value === CATALOG_VISIBILITY.INVITATION_ONLY) {
                  setValue('isSelfEnrollment', false, { shouldDirty: true });
                }
              },
            })}
            disabled={!isEditable('visibility')}
          >
            {CATALOG_VISIBILITY_VALUES.map((value) => (
              <option key={value} value={value}>
                {intl.formatMessage(messages[`corporate.catalog.form.visibility.option.${value}`])}
              </option>
            ))}
          </Form.Control>
          {visibility && CATALOG_VISIBILITY_VALUES.includes(visibility) && (
            <Form.Text>
              {intl.formatMessage(messages[`corporate.catalog.form.visibility.help.${visibility}`])}
            </Form.Text>
          )}
        </Form.Group>

        {/* Self Enrollment */}
        <Form.Group controlId="isSelfEnrollment" isInvalid={!!errors.isSelfEnrollment}>
          <div className="d-flex align-items-center">
            <Form.Label className="mb-0 flex-grow-1 h5 x-small">
              {intl.formatMessage(messages['corporate.catalog.form.self.enrollment.field'])}
            </Form.Label>
            <Form.Switch
              {...register('isSelfEnrollment')}
              floatLabelLeft
              disabled={!isEditable('isSelfEnrollment') || isInvitationOnly}
            />
          </div>
          {isInvitationOnly && (
            <Form.Text>
              {intl.formatMessage(messages['corporate.catalog.form.self.enrollment.invitation.only.hint'])}
            </Form.Text>
          )}
          {errors.isSelfEnrollment && (
            <Form.Control.Feedback type="invalid">
              {errors.isSelfEnrollment.message}
            </Form.Control.Feedback>
          )}
        </Form.Group>

        {/* Allowed Email Domains */}
        <Controller
          control={control}
          name="allowedEmailDomains"
          render={({ field: { value, onChange, onBlur } }) => (
            <EmailDomainsInput
              value={value}
              onChange={onChange}
              onBlur={onBlur}
              isEditable={isEditable}
              errorMessage={errors.allowedEmailDomains?.message}
            />
          )}
        />

      </Stack>
    );
  },
);

export default CatalogSettingsForm;
