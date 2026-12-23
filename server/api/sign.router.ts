import Router from 'koa-router';
import { UserModel } from 'model/user.model';
import { hashPassword, isPasswordHashed, verifyPassword } from '../lib/password';

const router = new Router({ prefix: '/sign' });

router.post('/login', async (ctx) => {
    const { account, password } = ctx.request.body as any;
    const user = await UserModel.findOne({ available: true, account, removed: false }).populate('groups');
    if (!user) {
        return ctx.throw(400, '用户名或密码错误！');
    }
    const stored = user.password as string;
    const valid = await verifyPassword(password, stored);
    if (!valid) {
        return ctx.throw(400, '用户名或密码错误！');
    }
    if (!isPasswordHashed(stored)) {
        user.password = await hashPassword(password);
        await user.save();
    }
    const json = user.toJSON() as any;
    delete json.password;
    ctx.session!.user = json;
    ctx.body = { msg: '登录成功！' };
});

router.get('/logout', async (ctx: any) => {
    ctx.session.user = null;
    ctx.body = { msg: '退出成功！' };
});
export default router;