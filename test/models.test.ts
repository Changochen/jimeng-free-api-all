import { describe, expect, test } from "bun:test";

import imageConfig from "./fixtures/image-config.json";
import videoConfig from "./fixtures/video-config.json";
import {
  getStaticModelConfigOrDefault,
  getStaticModelConfigs,
  mergeModelConfigs,
  parseModelConfigResponse,
  DEFAULT_IMAGE_MODEL,
  DEFAULT_VIDEO_MODEL,
} from "../src/api/controllers/models.ts";

const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i);

const videoModels = parseModelConfigResponse("video", videoConfig);
const imageModels = parseModelConfigResponse("image", imageConfig);
const byReqKey = (models: any[], key: string) => {
  const model = models.find((m) => m.modelReqKey === key);
  if (!model) throw new Error(`fixture 中没有 ${key}`);
  return model;
};

describe("官网视频模型配置解析", () => {
  test("Seedance 2.5：四档分辨率、标准计费类型、4~30 秒", () => {
    const m = byReqKey(videoModels, "dreamina_seedance_45_pro");
    expect(m.id).toBe("jimeng-video-seedance-2.5");
    expect(m.supportedResolutions).toEqual(["4k", "1080p", "720p", "480p"]);
    expect(m.defaultResolution).toBe("720p");
    expect(m.benefits).toMatchObject({
      "4k": "seedance_25_4k_output",
      "1080p": "seedance_25_1080p_output",
      "720p": "seedance_25_720p_output",
      "480p": "seedance_25_480p_output",
    });
    expect(m.defaultBenefit).toBe("seedance_25_720p_output");
    expect(m.supportedDurations).toEqual(range(4, 30));
  });

  test("Seedance 2.5 Flash", () => {
    const m = byReqKey(videoModels, "dreamina_seedance_45_flash");
    expect(m.id).toBe("jimeng-video-seedance-2.5-flash");
    expect(m.supportedResolutions).toEqual(["720p", "480p"]);
    expect(m.benefits["720p"]).toBe("seedance_25_flash_720p_output");
    expect(m.benefits["480p"]).toBe("seedance_25_flash_480p_output");
    expect(m.supportedDurations).toEqual(range(4, 30));
  });

  test("Seedance 2.0 mini：由 frames/fps 推导出的时长与静态配置一致", () => {
    const m = byReqKey(videoModels, "dreamina_seedance_40_mini");
    expect(m.supportedDurations).toEqual(range(4, 15));
    expect(m.defaultBenefit).toBe("seedance_20_mini_720p_output");
  });

  test("不会误选超长视频 / 无输入视频等计费变体", () => {
    for (const m of videoModels) {
      for (const benefit of Object.values(m.benefits || {})) {
        expect(benefit as string).not.toContain("long_video");
        expect(benefit as string).not.toContain("no_input_video");
      }
    }
  });

  test("默认计费类型对应默认分辨率", () => {
    for (const m of videoModels) {
      if (m.benefits?.[m.defaultResolution])
        expect(m.defaultBenefit).toBe(m.benefits[m.defaultResolution]);
    }
  });
});

describe("官网图片模型配置解析", () => {
  test("Seedream 5.5 使用静态 ID 与分辨率", () => {
    const m = byReqKey(imageModels, "high_aes_general_v55");
    expect(m.id).toBe("jimeng-image-5.5");
    expect(m.supportedResolutions).toEqual(["2k", "1.5k"]);
    expect(m.aliases).toContain("jimeng-image-seedream-5.5");
  });

  test("Seedream 5.0 Lite", () => {
    const m = byReqKey(imageModels, "high_aes_general_v50");
    expect(m.id).toBe(DEFAULT_IMAGE_MODEL);
    expect(m.supportedResolutions).toEqual(["4k", "2k"]);
  });
});

describe("静态模型表", () => {
  // 统一前 images.ts / videos.ts 各自维护的映射表，统一后必须解析到相同的 model_req_key
  const LEGACY_IMAGE_MAP: Record<string, string> = {
    "jimeng-image-5.5": "high_aes_general_v55",
    "jimeng-image-seedream-5.5": "high_aes_general_v55",
    "seedream-5.5": "high_aes_general_v55",
    "jimeng-image-5.0-pro": "high_aes_general_v50p_large",
    "jimeng-image-5.0-lite": "high_aes_general_v50",
    "jimeng-image-4.7": "high_aes_general_v43",
    "jimeng-image-4.6": "high_aes_general_v42",
    "jimeng-image-4.5": "high_aes_general_v40l",
    "jimeng-image-4.1": "high_aes_general_v41",
    "jimeng-image-4.0": "high_aes_general_v40",
    "jimeng-image-3.1": "high_aes_general_v30l_art_fangzhou:general_v3.0_18b",
    "jimeng-image-3.0": "high_aes_general_v30l:general_v3.0_18b",
    "jimeng-image-2.0-pro": "high_aes_general_v20_L:general_v2.0_L",
  };
  const LEGACY_VIDEO_MAP: Record<string, string> = {
    "jimeng-video-seedance-2.5": "dreamina_seedance_45_pro",
    "seedance-2.5": "dreamina_seedance_45_pro",
    "jimeng-video-seedance-2.5-flash": "dreamina_seedance_45_flash",
    "seedance-2.5-flash": "dreamina_seedance_45_flash",
    "jimeng-video-seedance-2.0-mini": "dreamina_seedance_40_mini",
    "jimeng-video-seedance-2.0": "dreamina_seedance_40_pro",
    "seedance-2.0": "dreamina_seedance_40_pro",
    "seedance-2.0-pro": "dreamina_seedance_40_pro",
    "jimeng-video-seedance-2.0-pro": "dreamina_seedance_40_pro",
    "jimeng-video-seedance-2.0-fast": "dreamina_seedance_40",
    "seedance-2.0-fast": "dreamina_seedance_40",
    "jimeng-video-seedance-2.0-fast-vip": "dreamina_seedance_40_vision",
    "seedance-2.0-fast-vip": "dreamina_seedance_40_vision",
    "jimeng-video-seedance-2.0-vip": "dreamina_seedance_40_pro_vision",
    "seedance-2.0-vip": "dreamina_seedance_40_pro_vision",
    "jimeng-video-seedance-1.5-pro": "dreamina_ic_generate_video_model_vgfm_3.5_pro",
    "jimeng-video-3.0-pro": "dreamina_ic_generate_video_model_vgfm_3.0_pro",
    "jimeng-video-3.0": "dreamina_ic_generate_video_model_vgfm_3.0",
    "jimeng-video-3.0-fast": "dreamina_ic_generate_video_model_vgfm_3.0_fast",
    "jimeng-video-s2.0": "dreamina_ic_generate_video_model_vgfm_lite",
    "jimeng-video-2.0-pro": "dreamina_ic_generate_video_model_vgfm1.0",
  };

  test.each(Object.entries(LEGACY_IMAGE_MAP))("图片模型 %s → %s", (id, reqKey) => {
    expect(getStaticModelConfigOrDefault(id, "image").modelReqKey).toBe(reqKey);
  });

  test.each(Object.entries(LEGACY_VIDEO_MAP))("视频模型 %s → %s", (id, reqKey) => {
    expect(getStaticModelConfigOrDefault(id, "video").modelReqKey).toBe(reqKey);
  });

  test("未知模型回落到默认模型", () => {
    expect(getStaticModelConfigOrDefault("not-a-model", "image").id).toBe(DEFAULT_IMAGE_MODEL);
    expect(getStaticModelConfigOrDefault("not-a-model", "video").id).toBe(DEFAULT_VIDEO_MODEL);
  });

  test("模型 ID 与别名不重复", () => {
    const seen = new Map<string, string>();
    for (const m of getStaticModelConfigs()) {
      for (const name of [m.id, ...(m.aliases || [])]) {
        expect(seen.has(`${m.type}:${name}`)).toBe(false);
        seen.set(`${m.type}:${name}`, m.id);
      }
    }
  });

  test("静态配置与官网配置合并后保留静态 ID 和别名", () => {
    const merged = mergeModelConfigs(getStaticModelConfigs("video"), videoModels);
    const m = merged.find((x) => x.modelReqKey === "dreamina_seedance_40_pro_vision")!;
    expect(m.id).toBe("jimeng-video-seedance-2.0-vip");
    expect(m.aliases).toContain("seedance-2.0-vip");
    expect(m.source).toBe("dynamic");
  });
});
