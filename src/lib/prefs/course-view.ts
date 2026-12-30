/* How a learner laid out the course pages on this computer (components/course-kit/course-view.tsx). */
export type CourseSideName = "left" | "right";
export type CourseLook = { left?: number; right?: number; noLeft?: boolean; noRight?: boolean; wide?: boolean };

export const COURSE_VIEW_KEY = "nd.course.view.v1";
/** In pixels; `rest` is the width without a choice (17rem and 19rem). The page always keeps room: globals.css. */
export const SIDE_WIDTH = { left: { min: 220, max: 460, rest: 272 }, right: { min: 240, max: 640, rest: 304 } } as const;

/** Inline <head> script: the chosen widths and hidden columns before the first paint, so nothing jumps. */
export const courseViewScript = `try{var c=JSON.parse(localStorage.getItem("${COURSE_VIEW_KEY}")||"null");if(c){var h=document.documentElement;if(+c.left)h.style.setProperty("--cl-l",+c.left+"px");if(+c.right)h.style.setProperty("--cl-r",+c.right+"px");if(c.noLeft)h.dataset.clLeft="";if(c.noRight)h.dataset.clRight="";if(c.wide)h.dataset.clWide=""}}catch(e){}`;
