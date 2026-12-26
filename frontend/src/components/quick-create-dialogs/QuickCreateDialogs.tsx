import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import { useCreateCategory } from '../../services/categoryService';
import { useCreatePaymentMethod } from '../../services/paymentMethodService';
import CategoryDialog, { type CategoryFormData } from '../category-dialog/CategoryDialog';
import PaymentTypeDialog, { type PaymentTypeFormData } from '../payment-type-dialog/PaymentTypeDialog';

export type QuickCreate = 'category' | 'paymentMethod';

interface QuickCreateDialogsProps {
  open: QuickCreate | null;
  onClose: () => void;
  onCategoryCreated: (categoryId: number) => void;
  onPaymentMethodCreated: (paymentMethodId: number) => void;
}

/** Adds the category or payment method that a form is missing. Keep it outside of that form, or saving here submits the form too. */
const QuickCreateDialogs = ({ open, onClose, onCategoryCreated, onPaymentMethodCreated }: QuickCreateDialogsProps) => {
  const { t } = useTranslation();
  const createCategory = useCreateCategory();
  const createPaymentMethod = useCreatePaymentMethod();

  const handleCategorySubmit = async (data: CategoryFormData) => {
    try {
      const { id } = await createCategory.mutateAsync(data);
      onCategoryCreated(id);
      onClose();
      toast.success(t('QUICK_CATEGORY_CREATED'));
    } catch {
      toast.error(t('QUICK_CATEGORY_CREATE_ERROR'));
    }
  };

  const handlePaymentMethodSubmit = async (data: PaymentTypeFormData) => {
    try {
      const { id } = await createPaymentMethod.mutateAsync(data);
      onPaymentMethodCreated(id);
      onClose();
      toast.success(t('QUICK_PAYMENT_METHOD_CREATED'));
    } catch {
      toast.error(t('QUICK_PAYMENT_METHOD_CREATE_ERROR'));
    }
  };

  return (
    <>
      <CategoryDialog
        open={open === 'category'}
        onClose={onClose}
        onSubmit={handleCategorySubmit}
        isLoading={createCategory.isPending}
      />
      <PaymentTypeDialog
        open={open === 'paymentMethod'}
        onClose={onClose}
        onSubmit={handlePaymentMethodSubmit}
        isLoading={createPaymentMethod.isPending}
      />
    </>
  );
};

export default QuickCreateDialogs;
