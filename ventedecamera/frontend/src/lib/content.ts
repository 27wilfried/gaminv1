/** Editorial console visuals, served locally. Image credits are in public/images. */
export type Picture = { src: string; alt: string };
export type HeroSlide = { image: Picture; eyebrow: string; title: [string,string]; text: string; cta: {label:string;categorySlug?:string;href?:string} };
export const categoryImages: Record<string,Picture> = {
 playstation:{src:"/images/gaming/playstation.jpg",alt:"PlayStation-5-Konsole mit Controller"},
 xbox:{src:"/images/gaming/xbox.jpg",alt:"Xbox-Konsole mit Controller"},
 nintendo:{src:"/images/gaming/nintendo.jpg",alt:"Nintendo-Switch-Konsole"},
};
export const defaultCategoryImage=categoryImages.playstation;
export const heroSlides: HeroSlide[]=Object.entries(categoryImages).map(([slug,image])=>({image,eyebrow:"PLAYER ONE",title:["Deine Konsole.","Dein Universum."],text:"Entdecke neue und refurbished Konsolen.",cta:{label:"Entdecken",categorySlug:slug}}));
export const editorialImage:Picture={src:"/images/reference/setup.jpg",alt:"Gaming-Setup"};
export const aboutImages={hero:editorialImage,street:categoryImages.xbox,still:categoryImages.nintendo};
export const contactImage=categoryImages.playstation;
