import { Complaint, User } from "../../Shared/models.js";
import { response } from "../../Shared/response.js";
import { verify } from "../../Shared/jwt.js";

export const handler = async (event) => {
  try {
    const authHeader = event.headers?.Authorization || event.headers?.authorization;
    if (!authHeader) return response(401, { error: "Missing token" });

    const token = authHeader.replace("Bearer ", "");
    const decoded = verify(token);

    // Roles authorized to see assigned/available tasks
    // Roles authorized to see assigned/available tasks
    if (!["ADMIN", "ADMIN_OFFICER", "FIELD_OFFICER"].includes(decoded.role)) {
      return response(403, { error: "Not authorized" });
    }

    let query = { isDeleted: { $ne: true } };

    if (decoded.role !== "ADMIN") {
      // Find user to get their categories (departments)
      const officer = await User.findById(decoded.userId);
      const categories = officer?.categories || [];

      query.$or = [
        { assignedOfficerId: decoded.userId },
        {
          assignedOfficerId: { $exists: false },
          categoryName: { $in: categories }
        },
        {
          assignedOfficerId: null,
          categoryName: { $in: categories }
        }
      ];
    }

    const complaints = await Complaint.find(query).sort({ createdAt: -1 });

    const mapped = complaints.map((c) => ({
      id: c.complaintId,
      title: c.title,
      citizen: c.citizenName || c.citizenEmail || c.userId,
      status: c.status,
      lastUpdated: c.updatedAt || c.createdAt,
      category: c.categoryName,
      assignedOfficerName: c.assignedOfficerName,
    }));

    return response(200, mapped);
  } catch (err) {
    console.error("Get Assigned Complaints Error:", err);
    return response(500, { error: err.message });
  }
};
