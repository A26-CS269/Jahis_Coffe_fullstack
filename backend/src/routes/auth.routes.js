import { Router } from 'express';
import { googleLogin, login, logout, me, register } from '../controllers/auth.controller.js';
import { authenticate } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { googleLoginSchema, loginSchema, registerSchema } from '../validators/auth.validator.js';

const router = Router();

router.post('/register', validate(registerSchema, 'body'), register);
router.post('/login', validate(loginSchema, 'body'), login);
router.post('/logout', logout);
router.get('/me', authenticate, me);
router.post('/google', validate(googleLoginSchema, 'body'), googleLogin);

export default router;
