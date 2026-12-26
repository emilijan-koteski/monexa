import { useEffect, useState } from 'react';
import { Alert, Box, Button, CircularProgress, Container, IconButton, InputAdornment, Link, Paper, Stack, TextField, Typography } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faEnvelope, faEye, faEyeSlash, faLock } from '@fortawesome/free-solid-svg-icons';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import { Link as RouterLink, useSearchParams } from 'react-router';
import { authErrorKey, useLogin } from '../../services/authService.ts';
import { HOME_PATH } from '../../navigation/appHistory.ts';
import { useAppNavigation } from '../../navigation/useAppNavigation.ts';
import LanguageChange from '../../components/language-change/LanguageChange.tsx';
import { changeLanguage } from '../../i18n.ts';
import { Language } from '../../enums/Language.ts';
import { sessionStorageUtils } from '../../utils/storage.ts';
import './login-page.scss';

const LoginPage = () => {
  const { openAfterSignIn } = useAppNavigation();
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const lang = searchParams.get('lang');
  const [showPassword, setShowPassword] = useState<boolean>(false);

  useEffect(() => {
    if (lang && Object.values(Language).includes(lang as Language)) {
      changeLanguage(lang as Language);
    }
  }, [lang]);

  const loginSchema = z.object({
    email: z
      .email({ message: t('EMAIL_INVALID') })
      .min(1, { message: t('EMAIL_REQUIRED') }),
    password: z
      .string({ message: t('PASSWORD_REQUIRED') })
      .min(1, { message: t('PASSWORD_REQUIRED') })
      .min(6, { message: t('PASSWORD_MIN_LENGTH') }),
  });

  type LoginFormData = z.infer<typeof loginSchema>;

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const loginMutation = useLogin();
  const errorKey = authErrorKey(loginMutation.error);

  const onSubmit = (data: LoginFormData) => {
    loginMutation.mutate({ ...data, email: data.email.trim().toLowerCase() }, {
      onSuccess: () => openAfterSignIn(sessionStorageUtils.getReturnTo() ?? HOME_PATH),
    });
  };

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  return (
    <div id="login-page">
      <Container maxWidth="sm">
        <Box className="login-container">
          <Box className="language-change-container">
            <LanguageChange/>
          </Box>

          <Paper className="login-paper">
            <Stack gap={{ xs: 2.5, sm: 4 }}>
              <Box className="login-header">
                <Typography variant="h3" component="h1" className="app-title">
                  {t('APP_TITLE')}
                </Typography>
                <Typography variant="h5" component="h2" className="login-title">
                  {t('LOGIN')}
                </Typography>
              </Box>

              {loginMutation.isError && (
                <Alert severity="error">
                  {errorKey ? t(errorKey) : loginMutation.error?.message || t('LOGIN_ERROR')}
                </Alert>
              )}

              <form onSubmit={handleSubmit(onSubmit)}>
                <Stack gap={{ xs: 2, sm: 3 }}>
                  <Controller
                    name="email"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        fullWidth
                        label={t('EMAIL')}
                        placeholder={t('ENTER_EMAIL')}
                        type="email"
                        error={!!errors.email}
                        helperText={errors.email?.message}
                        slotProps={{
                          input: {
                            startAdornment: (
                              <InputAdornment position="start">
                                <FontAwesomeIcon icon={faEnvelope}/>
                              </InputAdornment>
                            ),
                          },
                        }}
                      />
                    )}
                  />

                  <Controller
                    name="password"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        fullWidth
                        label={t('PASSWORD')}
                        placeholder={t('ENTER_PASSWORD')}
                        type={showPassword ? 'text' : 'password'}
                        error={!!errors.password}
                        helperText={errors.password?.message}
                        slotProps={{
                          input: {
                            startAdornment: (
                              <InputAdornment position="start">
                                <FontAwesomeIcon icon={faLock}/>
                              </InputAdornment>
                            ),
                            endAdornment: (
                              <InputAdornment position="end">
                                <IconButton
                                  onClick={togglePasswordVisibility}
                                  edge="end"
                                  aria-label={t(showPassword ? 'HIDE_PASSWORD' : 'SHOW_PASSWORD')}
                                >
                                  <FontAwesomeIcon
                                    icon={showPassword ? faEyeSlash : faEye}
                                  />
                                </IconButton>
                              </InputAdornment>
                            ),
                          },
                        }}
                      />
                    )}
                  />

                  <Box className="forgot-password-container">
                    <Link component={RouterLink} to="/forgot-password" variant="body2">
                      {t('FORGOT_PASSWORD')}
                    </Link>
                  </Box>

                  <Button
                    type="submit"
                    fullWidth
                    variant="contained"
                    size="large"
                    disabled={loginMutation.isPending}
                    className="login-button"
                  >
                    {loginMutation.isPending ? <CircularProgress size={24} color="inherit" /> : t('SIGN_IN')}
                  </Button>
                </Stack>
              </form>

              <Box className="register-link-container">
                <Typography variant="body2">
                  {t('DONT_HAVE_ACCOUNT')}{' '}
                  <Link component={RouterLink} to="/register">
                    {t('SIGN_UP')}
                  </Link>
                </Typography>
              </Box>
            </Stack>
          </Paper>

          <Box>
            <Typography variant="caption" color="text.secondary">
              Crafted with 💙 by Emilijan Koteski
            </Typography>
          </Box>
        </Box>
      </Container>
    </div>
  );
};

export default LoginPage;
