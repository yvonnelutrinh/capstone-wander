import { Router } from "express";
import initKnex from "knex";
import configuration from "../knexfile.js";
import { getVisitor } from "../lib/visitor.js";
const knex = initKnex(configuration);
const router = Router();

const storeIpAgent = async (req, theme) => {
    try {
        const { ip, hash } = getVisitor(req);
        const userData = {
            ip,
            machine: hash,
            theme,
        };

        const existingUser = await knex("users")
            .where({ ip: ip, machine: hash }).first();

        await knex("users").update({
            ...existingUser,
            theme,
            palette: JSON.stringify(existingUser.palette)
        }).where({ id: existingUser.id })
        
        // await knex("users")
        //     .insert(userData)
        //     .onConflict(["machine", "ip"])
        //     .merge({
        //         "ip": userData.ip,
        //         "theme": userData.theme,
        //         "updated_at": knex.fn.now()
        //     });

    } catch (error) {
        console.error(`Error logging user: ${error}`);
    }
}

router.route('/').get(async (req, res) => {
    try {
        const { ip, hash } = getVisitor(req);
        const existingUser = await knex("users")
            .where({ ip, machine: hash }).first();
        if (existingUser) {
            return res.status(200).send(existingUser.theme);
        }
        const defaultTheme = "dark";
        await storeIpAgent(req);
        res.status(200).send(defaultTheme);
    } catch (error) {
        res.status(500).json({ message: `Unable to retrieve theme: ${error}` });
    }
}).post(async (req, res) => {
    const { theme } = req.body;
    try {
        if (theme !== "light" && theme !== "dark") {
            return res.status(400).json({
                message: "Please provide valid theme (light or dark)",
            });
        }
        await storeIpAgent(req, theme);
        res.status(200).send(theme);
    } catch (error) {
        res.status(500).json({
            message: `Unable to update user theme prefence: ${error}`,
        });
    }
});

export default router;