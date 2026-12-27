import './categories-page.scss';
import { useState } from 'react';
import { Box, Button, Chip, CircularProgress, Container, IconButton, List, ListItem, ListItemText, Typography } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowLeft, faEdit, faPlus, faTrash } from '@fortawesome/free-solid-svg-icons';
import { useTranslation } from 'react-i18next';
import { useAppNavigation } from '../../../navigation/useAppNavigation';
import { isConflictError } from '../../../api/requestError';
import { useBudgets } from '../../../services/budgetService';
import { useCategories, useCreateCategory, useDeleteCategory, useSaveCategoryOrder, useUpdateCategory } from '../../../services/categoryService';
import { useChallenges } from '../../../services/challengeService';
import type { Category } from '../../../types/models';
import { CategoryType } from '../../../enums/CategoryType';
import { toast } from 'react-toastify';
import CategoryDialog, { type CategoryFormData } from '../../../components/category-dialog/CategoryDialog';
import ConfirmationDialog from '../../../components/confirmation-dialog/ConfirmationDialog';
import OrderButton from '../../../components/order-dialog/OrderButton';
import LoadError from '../../../components/load-error/LoadError';
import EmptyState from '../../../components/empty-state/EmptyState';

/** Says what else is deleted together with a category. */
const deleteMessage = (endsBudget?: boolean, endsChallenge?: boolean): string => {
  if (endsBudget && endsChallenge) return 'DELETE_CATEGORY_WITH_BUDGET_AND_CHALLENGE_MESSAGE';
  if (endsChallenge) return 'DELETE_CATEGORY_WITH_CHALLENGE_MESSAGE';
  return endsBudget ? 'DELETE_CATEGORY_WITH_BUDGET_MESSAGE' : 'DELETE_CATEGORY_MESSAGE';
};

const CategoriesPage = () => {
  const { t } = useTranslation();
  const { goBack } = useAppNavigation();
  const { data: categories, isLoading, isLoadingError, refetch } = useCategories();
  const { data: budgets } = useBudgets();
  const { data: challenges } = useChallenges();
  const createMutation = useCreateCategory();
  const updateMutation = useUpdateCategory();
  const deleteMutation = useDeleteCategory();
  const orderMutation = useSaveCategoryOrder();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [categoryToDelete, setCategoryToDelete] = useState<Category | null>(null);

  const handleBack = () => {
    goBack('/settings');
  };

  const handleNewCategory = () => {
    setSelectedCategory(null);
    setDialogOpen(true);
  };

  const handleEditCategory = (category: Category) => {
    setSelectedCategory(category);
    setDialogOpen(true);
  };

  const handleDeleteClick = (category: Category) => {
    setCategoryToDelete(category);
    setDeleteDialogOpen(true);
  };

  const handleDialogClose = () => {
    setDialogOpen(false);
    setSelectedCategory(null);
  };

  const handleDialogSubmit = async (data: CategoryFormData) => {
    try {
      if (selectedCategory) {
        await updateMutation.mutateAsync({
          id: selectedCategory.id,
          data: {
            name: data.name,
            type: data.type,
            description: data.description,
            color: data.color,
          },
        });
        toast.success(t('CATEGORY_UPDATED_SUCCESS'));
      } else {
        await createMutation.mutateAsync({
          name: data.name,
          type: data.type,
          description: data.description,
          color: data.color,
        });
        toast.success(t('CATEGORY_CREATED_SUCCESS'));
      }

      handleDialogClose();
    } catch (error) {
      if (isConflictError(error)) {
        toast.error(t('CATEGORY_TYPE_IN_USE'));
        return;
      }
      const errorMessage =
        error instanceof Error ? error.message : t('CATEGORY_SAVE_ERROR');
      toast.error(errorMessage);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!categoryToDelete) return;

    try {
      await deleteMutation.mutateAsync(categoryToDelete.id);
      toast.success(t('CATEGORY_DELETED_SUCCESS'));
      setDeleteDialogOpen(false);
      setCategoryToDelete(null);
    } catch (error) {
      toast.error(t(isConflictError(error) ? 'CATEGORY_IN_USE' : 'CATEGORY_DELETE_ERROR'));
    }
  };

  const handleDeleteCancel = () => {
    setDeleteDialogOpen(false);
    setCategoryToDelete(null);
  };

  const endsBudget = budgets?.some(
    ({ categoryIds }) => categoryIds.length === 1 && categoryIds[0] === categoryToDelete?.id,
  );

  const endsChallenge = challenges?.some(({ categoryId }) => categoryId === categoryToDelete?.id);

  const isAnyMutationLoading =
    createMutation.isPending ||
    updateMutation.isPending ||
    deleteMutation.isPending;

  return (
    <>
      <Container maxWidth="md" id="categories-page">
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
            {t('CATEGORIES')}
          </Typography>
          <OrderButton
            title={t('ORDER_CATEGORIES')}
            items={categories ?? []}
            isSaving={orderMutation.isPending}
            onSave={orderMutation.mutateAsync}
          />
          <Button
            variant="contained"
            color="primary"
            onClick={handleNewCategory}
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
        ) : categories && categories.length > 0 ? (
          <List className="category-list">
            {categories.map((category) => (
              <ListItem
                key={category.id}
                disablePadding
                className="category-list-item"
              >
                <Box className="category-item">
                  <Box className="category-info">
                    {category.color && (
                      <Box
                        className="category-color-indicator"
                        sx={{ backgroundColor: category.color }}
                      />
                    )}
                    <Box className="category-details">
                      <ListItemText
                        primary={category.name}
                        secondary={category.description}
                        className="category-text"
                      />
                      <Chip
                        label={t(category.type)}
                        size="small"
                        color={category.type === CategoryType.INCOME ? 'success' : 'error'}
                        className="category-type-chip"
                      />
                    </Box>
                  </Box>
                  <Box className="action-buttons">
                    <IconButton
                      color="secondary"
                      size="large"
                      onClick={() => handleEditCategory(category)}
                      aria-label={t('EDIT_ITEM', { name: category.name })}
                      disabled={isAnyMutationLoading}
                    >
                      <FontAwesomeIcon icon={faEdit} fontSize="medium" />
                    </IconButton>
                    <IconButton
                      color="error"
                      size="large"
                      onClick={() => handleDeleteClick(category)}
                      aria-label={t('DELETE_ITEM', { name: category.name })}
                      disabled={isAnyMutationLoading}
                    >
                      <FontAwesomeIcon icon={faTrash} fontSize='medium' />
                    </IconButton>
                  </Box>
                </Box>
              </ListItem>
            ))}
          </List>
        ) : (
          <EmptyState title={t('NO_CATEGORIES_TITLE')} message={t('NO_CATEGORIES_MESSAGE')} />
        )}
      </Container>

      <CategoryDialog
        open={dialogOpen}
        onClose={handleDialogClose}
        onSubmit={handleDialogSubmit}
        category={selectedCategory}
        isLoading={isAnyMutationLoading}
      />

      <ConfirmationDialog
        open={deleteDialogOpen}
        onClose={handleDeleteCancel}
        onConfirm={handleDeleteConfirm}
        isLoading={deleteMutation.isPending}
        title="DELETE_CATEGORY_TITLE"
        message={deleteMessage(endsBudget, endsChallenge)}
        confirmText="DELETE"
        confirmColor="error"
      />
    </>
  );
};

export default CategoriesPage;
