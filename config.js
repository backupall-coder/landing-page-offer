/**
 * CAU HINH LANDING PAGE - AFFILIATE LINK ROUTER
 * ================================================
 * Sua file nay de thay doi link va ma khuyen mai.
 * Moi khach truy cap se duoc gan 1 offer rieng theo session.
 *
 * Cach dung:
 * 1. Them/sua cac offer trong mang OFFERS ben duoi
 * 2. Upload ca 3 file (config.js, index.html, offer.html) len Vercel/Netlify
 * 3. Chia se link trang index.html cho khach
 */

window.OFFERS = [
  {
    label: "Shopee Deal 1",
    link: "https://shope.ee/example-link-1",
    code: "GIAM10K",
    discount: "Giam 10K",
    weight: 1
  },
  {
    label: "Shopee Deal 2",
    link: "https://shope.ee/example-link-2",
    code: "GIAM20K",
    discount: "Giam 20K",
    weight: 1
  },
  {
    label: "Shopee Deal 3",
    link: "https://shope.ee/example-link-3",
    code: "GIAM30K",
    discount: "Giam 30K cho don tu 200K",
    weight: 1
  }
];

window.CONFIG = {
  method: "weighted-random",
  sessionHours: 24,
  storageKey: "aff_offer",

  landing: {
    title: "Uu dai doc quyen danh cho ban",
    subtitle: "San sale khung - Co han hom nay!",
    description: "Chung toi da chon loc nhung uu dai tot nhat danh rieng cho ban. Bam nut ben duoi de xem ma khuyen mai va link mua hang cua ban.",
    buttonText: "Xem uu dai cua toi",
    color: "#4f46e5",
    trustText: "1,000+ nguoi da nhan uu dai"
  }
};
