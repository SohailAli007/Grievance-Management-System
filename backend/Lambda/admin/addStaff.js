
import { PutCommand } from "@aws-sdk/lib-dynamodb";
import { ddb } from "../../Shared/db.js";
import { response } from "../../Shared/response.js";
import { verify } from "../../Shared/jwt.js";
import bcrypt from "bcryptjs";

export const handler = async (event) => {
    try {
        const authHeader = event.headers?.Authorization || event.headers?.authorization;
        if (!authHeader) {
            return response(401, { error: "Missing Authorization header" });
        }

        const token = authHeader.replace("Bearer ", "");
        const requester = verify(token);

        if (requester.role !== "Admin") {
            return response(403, { error: "Only Admins can add staff (Officers/Admins)" });
        }

        const { name, email, password, role, categories, departmentId } = JSON.parse(event.body);

        if (!["Officer", "Admin"].includes(role)) {
            return response(400, { error: "Invalid staff role. Must be Officer or Admin." });
        }

        const hashedPass = await bcrypt.hash(password, 10);

        const user = {
            userId: `staff-${Date.now()}`,
            name: name || null,
            email,
            password: hashedPass,
            role,
            departmentId: departmentId || null,
            categories:
                role === "Officer" && (!Array.isArray(categories) || categories.length === 0)
                    ? ["Public Service", "Other"]
                    : Array.isArray(categories)
                        ? categories
                        : [],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            isDeleted: false
        };

        await ddb.send(
            new PutCommand({
                TableName: process.env.USER_TABLE,
                Item: user,
            })
        );

        return response(200, { message: `${role} added successfully`, userId: user.userId });
    } catch (err) {
        return response(500, { error: err.message });
    }
};
