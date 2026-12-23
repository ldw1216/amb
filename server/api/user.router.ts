import Router from 'koa-router';
import { GroupModel } from 'model/group.model';
import { UserModel } from 'model/user.model';
import { hashPassword, hashPasswordIfNeeded, verifyPassword } from '../lib/password';

const router = new Router({ prefix: '/user' });

const DEFAULT_PASSWORD = '111111';

router.get('/', async (ctx) => {
    const condition = ctx.query.condition !== undefined ? JSON.parse(ctx.query.condition) || {} : {};
    if (condition.admin) {
        const groups = await GroupModel.find({ admin: condition.admin }, { _id: 1 });
        delete condition.admin;
        condition.groups = { $in: condition.groups ? groups.concat(condition.groups) : groups };
    }
    ctx.body = await UserModel.find(condition, { password: 0, removed: 0, extranet: 0 }).populate('groups', ['name', '_id']);
});

router.post('/', async (ctx) => {
    const body = { ...ctx.request.body } as any;
    if (body.password) {
        body.password = await hashPassword(body.password);
    }
    await new UserModel(body).save();
    ctx.body = { msg: '保存成功' };
});

router.get('/resetPassword/:id', async (ctx) => {
    const hashed = await hashPassword(DEFAULT_PASSWORD);
    await UserModel.findOneAndUpdate(ctx.params.id, { password: hashed });
    ctx.body = { msg: '修改密码成功!' };
});

router.get('/me', async (ctx) => {
    const user = ctx.session!.user;
    ctx.body = { ...user };
});

router.post('/password', async (ctx) => {
    const body = ctx.request.body as any;
    const data = await UserModel.findById(body._id) as any;
    if (!data) {
        return ctx.throw(400, '用户不存在');
    }
    const valid = await verifyPassword(body.password, data.password);
    if (!valid) {
        return ctx.throw(400, '原密码输入错误！');
    }
    if (body.xpassword !== body.spassword) {
        return ctx.throw(400, '两次新密码不一致！');
    }
    try {
        await UserModel.findByIdAndUpdate(body._id, { password: await hashPassword(body.xpassword) });
    } catch (e) {
        return ctx.throw(400, '用户名或密码错误');
    }
    return ctx.body = { code: 200, msg: '密码更新成功' };
});

router.post('/:id', async (ctx) => {
    const body = { ...ctx.request.body } as any;
    if (body.password) {
        body.password = await hashPasswordIfNeeded(body.password);
    } else {
        delete body.password;
    }
    await UserModel.findByIdAndUpdate(ctx.params.id, body);
    ctx.body = { msg: '保存成功' };
});
export default router;