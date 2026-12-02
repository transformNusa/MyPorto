import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const rolls = defineCollection({
  loader: glob({ base: "./src/content/rolls", pattern: "**/*.json" }),
  schema: z.object({
    order: z.number(),
    title: z.string(),
    slug: z.string(),
    rasa: z.enum(["Fokus", "Gairah", "Hening", "Jejak"]),
    year: z.number(),
    note: z.string(),
    ambient: z.string(),
    layout: z.array(z.enum(["A", "B", "C"])).optional(),
    photos: z.array(
      z.object({
        file: z.string(),
        frame: z.string(),
        alt: z.string(),
        story: z.string(),
        subject: z.string().optional(),
        lighting: z.string().optional(),
        size: z.enum(["large", "medium", "small"]).optional(),
        ratio: z.enum(["4:5", "2:3", "3:2"]).optional(),
        focus: z.object({
          x: z.number().min(0).max(1),
          y: z.number().min(0).max(1),
        }),
        caption: z.string().optional(),
        favorite: z.boolean().default(false),
      }),
    ),
  }),
});

const projects = defineCollection({
  loader: glob({ base: "./src/content/projects", pattern: "**/*.md" }),
  schema: z.object({
    order: z.number(),
    title: z.string(),
    kind: z.string(),
    summary: z.string(),
    role: z.string(),
    technologies: z.array(z.string()),
    outcome: z.string().default(""),
    image: z.string().default(""),
    imageAlt: z.string(),
    demo: z.string().default(""),
    source: z.string().default(""),
  }),
});

export const collections = { rolls, projects };
