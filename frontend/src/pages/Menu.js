import React, { useEffect, useState } from "react";
import axios from "axios";
import {
  FaThLarge,
  FaHamburger,
  FaGlassMartiniAlt,
  FaIceCream,
} from "react-icons/fa";
import MenuItem from "../Component/MenuItem";
import menuHero from "../Imgs/abouthero.png";
import "../styles/Menu.css";

const categories = [
  { name: "All", icon: <FaThLarge /> },
  { name: "Food", icon: <FaHamburger /> },
  { name: "Drinks", icon: <FaGlassMartiniAlt /> },
  { name: "Desserts", icon: <FaIceCream /> },
];

function Menu() {
  const [menu, setMenu] = useState([]);
  const [active, setActive] = useState("All");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMenu = async () => {
      try {
        const API_URL = process.env.REACT_APP_API_URL;
        const res = await axios.get(`${API_URL}/menu`);
        setMenu(res.data);
      } catch (err) {
        console.log(err);
      } finally {
        setLoading(false);
      }
    };
    fetchMenu();
  }, []);

  const shown =
    active === "All" ? menu : menu.filter((i) => i.category === active);

  const countOf = (c) =>
    c === "All" ? menu.length : menu.filter((i) => i.category === c).length;

  return (
    <div className="mn">
      {/* HERO */}
      <section
        className="mn-hero"
        style={{
          backgroundImage: `linear-gradient(180deg, rgba(0,0,0,0.55), rgba(0,0,0,0.75)), url(${menuHero})`,
        }}
      >
        <div className="mn-hero-inner">
          <span className="mn-eyebrow">Our Menu</span>
          <h1>
            Something for every <span>craving</span>
          </h1>
          <p>Fresh food, cold drinks and sweet desserts, all in one place.</p>
        </div>
      </section>

      {/* TABS */}
      <div className="mn-tabs">
        {categories.map((c) => (
          <button
            key={c.name}
            className={`mn-tab ${active === c.name ? "active" : ""}`}
            onClick={() => setActive(c.name)}
          >
            <span className="mn-tab-icon">{c.icon}</span>
            {c.name} <small>{countOf(c.name)}</small>
          </button>
        ))}
      </div>

      {/* GRID: key=active ليعيد الـ animation عند تغيير التبويب */}
      <div className="mn-grid" key={active}>
        {loading &&
          [1, 2, 3, 4].map((i) => <div className="mn-skeleton" key={i} />)}

        {!loading &&
          shown.map((item, index) => (
            <div
              className="mn-anim"
              key={item.id}
              style={{ animationDelay: `${Math.min(index, 12) * 60}ms` }}
            >
              <MenuItem
                name={item.item_name}
                price={Number(item.price)}
                image={item.image}
                item={item}
              />
            </div>
          ))}
      </div>

      {!loading && shown.length === 0 && (
        <p className="mn-empty">No items in this category yet.</p>
      )}
    </div>
  );
}

export default Menu;