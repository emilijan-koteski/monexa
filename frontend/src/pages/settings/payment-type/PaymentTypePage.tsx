import './payment-type-page.scss';
import { useState } from 'react';
import { Box, Button, CircularProgress, Container, IconButton, List, ListItem, ListItemText, Typography } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowLeft, faEdit, faPlus, faTrash } from '@fortawesome/free-solid-svg-icons';
import { useTranslation } from 'react-i18next';
import { useAppNavigation } from '../../../navigation/useAppNavigation';
import { isConflictError } from '../../../api/requestError';
import { useCreatePaymentMethod, useDeletePaymentMethod, usePaymentMethods, useSavePaymentMethodOrder, useUpdatePaymentMethod } from '../../../services/paymentMethodService';
import type { PaymentMethod } from '../../../types/models';
import { toast } from 'react-toastify';
import PaymentTypeDialog, { type PaymentTypeFormData } from '../../../components/payment-type-dialog/PaymentTypeDialog.tsx';
import ConfirmationDialog from '../../../components/confirmation-dialog/ConfirmationDialog';
import OrderButton from '../../../components/order-dialog/OrderButton';
import LoadError from '../../../components/load-error/LoadError';
import EmptyState from '../../../components/empty-state/EmptyState';

const PaymentTypePage = () => {
  const { t } = useTranslation();
  const { goBack } = useAppNavigation();
  const { data: paymentMethods, isLoading, isLoadingError, refetch } = usePaymentMethods();
  const createMutation = useCreatePaymentMethod();
  const updateMutation = useUpdatePaymentMethod();
  const deleteMutation = useDeletePaymentMethod();
  const orderMutation = useSavePaymentMethodOrder();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<PaymentMethod | null>(null);
  const [paymentMethodToDelete, setPaymentMethodToDelete] = useState<PaymentMethod | null>(null);

  const handleBack = () => {
    goBack('/settings');
  };

  const handleNewPaymentMethod = () => {
    setSelectedPaymentMethod(null);
    setDialogOpen(true);
  };

  const handleEditPaymentMethod = (paymentMethod: PaymentMethod) => {
    setSelectedPaymentMethod(paymentMethod);
    setDialogOpen(true);
  };

  const handleDeleteClick = (paymentMethod: PaymentMethod) => {
    setPaymentMethodToDelete(paymentMethod);
    setDeleteDialogOpen(true);
  };

  const handleDialogClose = () => {
    setDialogOpen(false);
    setSelectedPaymentMethod(null);
  };

  const handleDialogSubmit = async (data: PaymentTypeFormData) => {
    try {
      if (selectedPaymentMethod) {
        await updateMutation.mutateAsync({
          id: selectedPaymentMethod.id,
          data: { name: data.name },
        });
        toast.success(t('PAYMENT_TYPE_UPDATED_SUCCESS'));
      } else {
        await createMutation.mutateAsync({ name: data.name });
        toast.success(t('PAYMENT_TYPE_CREATED_SUCCESS'));
      }

      handleDialogClose();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : t('PAYMENT_TYPE_SAVE_ERROR');
      toast.error(errorMessage);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!paymentMethodToDelete) return;

    try {
      await deleteMutation.mutateAsync(paymentMethodToDelete.id);
      toast.success(t('PAYMENT_TYPE_DELETED_SUCCESS'));
      setDeleteDialogOpen(false);
      setPaymentMethodToDelete(null);
    } catch (error) {
      toast.error(t(isConflictError(error) ? 'PAYMENT_TYPE_IN_USE' : 'PAYMENT_TYPE_DELETE_ERROR'));
    }
  };

  const handleDeleteCancel = () => {
    setDeleteDialogOpen(false);
    setPaymentMethodToDelete(null);
  };

  const isAnyMutationLoading =
    createMutation.isPending ||
    updateMutation.isPending ||
    deleteMutation.isPending;

  return (
    <>
      <Container maxWidth="md" id="payment-type-page">
        <Box className="page-header">
          <IconButton
            color="primary"
            onClick={handleBack}
            className="back-button"
            aria-label={t('BACK')}
          >
            <FontAwesomeIcon icon={faArrowLeft} />
          </IconButton>
          <Typography
            variant="h5"
            component="h1"
            color="text.primary"
            fontWeight="600"
            className="page-title"
          >
            {t('PAYMENT_TYPE')}
          </Typography>
          <OrderButton
            title={t('ORDER_PAYMENT_METHODS')}
            items={paymentMethods ?? []}
            isSaving={orderMutation.isPending}
            onSave={orderMutation.mutateAsync}
          />
          <Button
            variant="contained"
            color="primary"
            onClick={handleNewPaymentMethod}
            className="add-button"
            startIcon={<FontAwesomeIcon icon={faPlus} />}
          >
            {t('NEW')}
          </Button>
        </Box>

        {isLoading ? (
          <Box className="loading-container">
            <CircularProgress />
          </Box>
        ) : isLoadingError ? (
          <LoadError onRetry={refetch} />
        ) : paymentMethods && paymentMethods.length > 0 ? (
          <List className="payment-type-list">
            {paymentMethods.map((paymentMethod) => (
              <ListItem
                key={paymentMethod.id}
                disablePadding
                className="payment-type-list-item"
              >
                <Box className="payment-type-item">
                  <ListItemText
                    primary={paymentMethod.name}
                    className="payment-type-text"
                  />
                  <Box className="action-buttons">
                    <IconButton
                      color="secondary"
                      size="large"
                      onClick={() => handleEditPaymentMethod(paymentMethod)}
                      aria-label={t('EDIT_ITEM', { name: paymentMethod.name })}
                      disabled={isAnyMutationLoading}
                    >
                      <FontAwesomeIcon icon={faEdit} fontSize="medium" />
                    </IconButton>
                    <IconButton
                      color="error"
                      size="large"
                      onClick={() => handleDeleteClick(paymentMethod)}
                      aria-label={t('DELETE_ITEM', { name: paymentMethod.name })}
                      disabled={isAnyMutationLoading}
                    >
                      <FontAwesomeIcon icon={faTrash} fontSize="medium" />
                    </IconButton>
                  </Box>
                </Box>
              </ListItem>
            ))}
          </List>
        ) : (
          <EmptyState title={t('NO_PAYMENT_TYPES_TITLE')} message={t('NO_PAYMENT_TYPES_MESSAGE')} />
        )}
      </Container>

      <PaymentTypeDialog
        open={dialogOpen}
        onClose={handleDialogClose}
        onSubmit={handleDialogSubmit}
        paymentMethod={selectedPaymentMethod}
        isLoading={isAnyMutationLoading}
      />

      <ConfirmationDialog
        open={deleteDialogOpen}
        onClose={handleDeleteCancel}
        onConfirm={handleDeleteConfirm}
        isLoading={deleteMutation.isPending}
        title="DELETE_PAYMENT_TYPE_TITLE"
        message="DELETE_PAYMENT_TYPE_MESSAGE"
        confirmText="DELETE"
        confirmColor="error"
      />
    </>
  );
};

export default PaymentTypePage;
