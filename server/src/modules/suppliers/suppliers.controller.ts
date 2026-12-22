import { Request, Response } from "express";
import { z } from "zod";
import { suppliersService } from "./suppliers.service";

const supplierSchema = z.object({
  name: z.string().min(1, "Name is required"),
  contactPerson: z.string().optional().default(""),
  phone: z.string().optional().default(""),
  email: z.union([z.string().email("Enter a valid email"), z.literal("")]).optional().default(""),
  address: z.string().optional(),
});

const quickSupplierSchema = z.object({
  name: z.string().min(1, "Name is required"),
});

export const suppliersController = {
  async list(_req: Request, res: Response) {
    res.json(await suppliersService.getAll());
  },
  async create(req: Request, res: Response) {
    const parsed = supplierSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
    res.status(201).json(await suppliersService.create(parsed.data));
  },
  async quickCreate(req: Request, res: Response) {
    const parsed = quickSupplierSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
    res.status(201).json(await suppliersService.quickCreate(parsed.data.name));
  },
  async update(req: Request, res: Response) {
    const parsed = supplierSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
    res.json(await suppliersService.update(String(req.params.id), parsed.data));
  },
  async remove(req: Request, res: Response) {
    await suppliersService.remove(String(req.params.id));
    res.status(204).send();
  },
};