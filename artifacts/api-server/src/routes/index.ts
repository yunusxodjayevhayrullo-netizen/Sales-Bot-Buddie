import { Router, type IRouter } from "express";
import healthRouter from "./health";
import webhookRouter from "./webhook";
import ordersRouter from "./orders";
import conversationsRouter from "./conversations";
import productsRouter from "./products";
import usersRouter from "./users";
import openrouterRouter from "./openrouter";

const router: IRouter = Router();

router.use(healthRouter);
router.use(webhookRouter);
router.use(ordersRouter);
router.use(conversationsRouter);
router.use(productsRouter);
router.use(usersRouter);
router.use(openrouterRouter);

export default router;
